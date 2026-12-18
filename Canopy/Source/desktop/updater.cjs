'use strict'
const fs = require('node:fs/promises')
const { createReadStream } = require('node:fs')
const { randomBytes, createHash, createPublicKey, verify } = require('node:crypto')
const path = require('node:path')

const APP = 'com.canopy.jungle'
const MAX_HTML = 256 * 1024 * 1024
const MAX_MANIFEST = 4096
const STALL = 45000
// Online releases. Nothing here is trusted: only a signed manifest is accepted.
const ONLINE = {kind:'https',base:'https://github.com/Infuge532/Canopy/releases/latest/download/'}
const versionRE = /^(?:0|[1-9]\d{0,6})(?:\.(?:0|[1-9]\d{0,6})){2}$/
class UpdateError extends Error {}
function requireUpdate(condition, message) {
  if (!condition) throw new UpdateError(message)
}
function compare(a, b) {
  requireUpdate(typeof a === 'string' && typeof b === 'string' &&
    versionRE.test(a) && versionRE.test(b), 'Invalid release version.')
  const x = a.split('.').map(Number), y = b.split('.').map(Number)
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}
const digest = data => createHash('sha256').update(data).digest('hex')
// The manifest never chooses a path or an executable. Only a signed hash
// can select an immutable, game-only HTML payload in the same directory.
const filename = m => 'Canopy-' + m.sha256 + '.html'
function payload({app, format, version, bytes, sha256}) {
  return Buffer.from(JSON.stringify({app, format, version, bytes, sha256}))
}
// The key file may hold several public keys (one PEM block each).
function publicKeys(pem) {
  const blocks = String(pem).match(/-----BEGIN PUBLIC KEY-----[^-]+-----END PUBLIC KEY-----/g)
  requireUpdate(blocks?.length, 'The update key is missing.')
  return blocks.map(block => createPublicKey(block))
}
function authenticate(m, keys) {
  requireUpdate(m && m.app === APP && m.format === 1 &&
    Number.isSafeInteger(m.bytes) && m.bytes > 0 && m.bytes <= MAX_HTML &&
    typeof m.sha256 === 'string' && /^[0-9a-f]{64}$/.test(m.sha256) &&
    typeof m.signature === 'string' && /^[A-Za-z0-9+/]{86}==$/.test(m.signature) &&
    Object.keys(m).length === 6, 'Invalid update manifest.')
  compare(m.version, '0.0.0')
  requireUpdate([].concat(keys).some(key => verify(null, payload(m), key, Buffer.from(m.signature,'base64'))),
    'Update signature check failed.')
  return m
}
function verifyPage(m, data) {
  requireUpdate(data.length === m.bytes && digest(data) === m.sha256,
    'The game file did not match its signed manifest.')
  return data
}
function httpsBase(input) {
  let url
  try { url = new URL(input) } catch {}
  requireUpdate(url && url.protocol === 'https:' && !url.username && !url.password &&
    !url.search && !url.hash && url.href.length <= 2048, 'Use an HTTPS update folder URL without credentials, query or fragment.')
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url.href
}
async function readSource(source, name, limit, progress) {
  let stream, timer, controller
  // Large downloads may be slow. Give up only when no data arrives.
  const alive = () => {
    if (!controller) return
    clearTimeout(timer)
    timer = setTimeout(()=>controller.abort(new UpdateError('The download stopped. Check your internet connection and try again.')), STALL)
  }
  try {
  if (source.kind === 'folder') {
    requireUpdate(path.isAbsolute(source.base), 'Choose a shared updates folder.')
    const file = path.join(source.base, name)
    const info = await fs.stat(file)
    requireUpdate(info.isFile() && info.size <= limit, 'Invalid or oversized update file.')
    stream = createReadStream(file, {end:limit})
  } else {
    requireUpdate(source.kind === 'https', 'Choose a shared folder or HTTPS source.')
    const url = new URL(name, httpsBase(source.base))
    controller = new AbortController()
    alive()
    const response = await fetch(url, {redirect:'follow', signal:controller.signal,
      headers:{'cache-control':'no-cache'}, credentials:'omit'})
    if (!response.ok || !response.body || !response.url.startsWith('https://') ||
        Number(response.headers.get('content-length')) > limit) {
      await response.body?.cancel()
      if (response.status === 404 && name === 'manifest.json') throw new UpdateError('No update has been published yet.')
      throw new UpdateError('The HTTPS source did not return a valid update file.')
    }
    stream = response.body
  }
  let size = 0
  const blocks = []
  for await (const block of stream) {
    alive()
    size += block.length
    requireUpdate(size <= limit, 'Update file exceeds the expected size.')
    blocks.push(block)
    progress?.(size)
  }
  return Buffer.concat(blocks, size)
  } catch (e) {
    if (e instanceof UpdateError) throw e
    if (controller?.signal.aborted) throw controller.signal.reason
    if (source.kind === 'https') throw new UpdateError('Could not reach the update server. Check your internet connection and try again.')
    throw e
  } finally { clearTimeout(timer) }
}
async function atomic(file, data) {
  const temp = file + '.' + randomBytes(12).toString('hex') + '.part'
  const handle = await fs.open(temp, 'wx', 0o600)
  try {
    try {
      await handle.writeFile(data)
      await handle.sync()
    } finally { await handle.close() }
    await fs.rename(temp, file)
  } finally { await fs.unlink(temp).catch(()=>{}) }
}
async function readJSON(file) {
  try { return JSON.parse(await fs.readFile(file,'utf8')) }
  catch (e) {
    if (e.code === 'ENOENT' || e instanceof SyntaxError) return null
    throw e
  }
}
class GameUpdates {
  constructor(directory, publicKey, bundledVersion) {
    this.directory = directory
    this.key = publicKeys(publicKey)
    this.bundledVersion = bundledVersion
    this.stateFile = path.join(directory, 'state.json')
    this.settingsFile = path.join(directory, 'source.json')
    this.state = {active:null,previous:null,pending:null,failed:null}
    this.progress = null
  }
  async init() {
    await fs.mkdir(this.directory, {recursive:true,mode:0o700})
    const stored = await readJSON(this.stateFile)
    for (const field of Object.keys(this.state)) {
      const record = stored?.[field]
      if (!record) continue
      try {
        authenticate(record,this.key)
        if (compare(record.version,this.bundledVersion) > 0) this.state[field] = record
      } catch { /* An invalid cached record cannot select a file. */ }
    }
    return this
  }
  async save(change) {
    const state = {...this.state,...change}
    await atomic(this.stateFile, JSON.stringify(state))
    this.state = state
  }
  async source() {
    const config = await readJSON(this.settingsFile)
    if (config?.kind === 'https') return {kind:'https',base:httpsBase(config.base)}
    if (config?.kind === 'folder' && typeof config.base === 'string' &&
      path.isAbsolute(config.base)) return config
    return null
  }
  // One check at a time. A click during the launch check joins that check.
  // automatic: skip a version that already failed to start here.
  online(automatic=false) {
    if (!this.checking) this.checking = this.stage(ONLINE,{automatic,remember:false}).finally(()=>{this.checking=null})
    return this.checking
  }
  async stage(source,{automatic=false,remember=true}={}) {
    const raw = await readSource(source, 'manifest.json', MAX_MANIFEST)
    let record
    try { record = JSON.parse(raw.toString('utf8')) }
    catch { throw new UpdateError('The source did not contain a valid update manifest.') }
    const m = authenticate(record, this.key)
    const {pending, active} = this.state
    const installed = active?.version || this.bundledVersion
    if (compare(m.version, installed) <= 0 ||
        pending && compare(m.version,pending.version) <= 0) {
      if (remember) await atomic(this.settingsFile, JSON.stringify(source))
      return pending ? 'Version ' + pending.version + ' is ready. Restart to update.' :
        'Canopy ' + installed + ' is up to date.'
    }
    if (automatic && this.state.failed?.sha256 === m.sha256) return 'Version ' + m.version + ' did not start on this computer.'
    const name = filename(m)
    const data = verifyPage(m, await readSource(source,name,m.bytes,
      size => this.progress?.(m.version, Math.floor(size / m.bytes * 100))))
    await atomic(path.join(this.directory,name),data)
    if (remember) await atomic(this.settingsFile, JSON.stringify(source))
    await this.save({pending:m})
    return 'Version ' + m.version + ' is ready. Restart to update.'
  }
  // Each game file is large. Keep only the ones a launch could still use.
  async prune() {
    const keep = new Set(Object.entries(this.state).filter(([k,m])=>m&&k!=='failed').map(([,m])=>filename(m)))
    for (const name of await fs.readdir(this.directory)) {
      if (/^Canopy-[0-9a-f]{64}\.html$/.test(name) && !keep.has(name) || name.endsWith('.part'))
        await fs.unlink(path.join(this.directory,name)).catch(()=>{})
    }
  }
  // Record a trial as consumed before loading it. If the process dies before
  // readiness, the previous active version is still authoritative on disk.
  async launch(load) {
    const {pending,active,previous}=this.state
    if (pending) await this.save({pending:null,failed:pending})
    for (const m of [pending,active,previous]) {
      if (!m) continue
      try {
        authenticate(m,this.key)
        const data = verifyPage(m, await readSource(
          {kind:'folder',base:this.directory},filename(m),m.bytes))
        await load(data,m.version)
      } catch {
        this.rolledBack = true
        continue
      }
      if (m !== active) await this.save({active:m,previous:m === pending ? active : null,pending:null,
        failed:m === pending ? null : this.state.failed})
      return m.version
    }
    if (active || previous) await this.save({active:null,previous:null,pending:null})
    await load(null,this.bundledVersion)
    return this.bundledVersion
  }
}
module.exports = {APP,MAX_HTML,ONLINE,publicKeys,digest,filename,payload,authenticate,atomic,compare,httpsBase,UpdateError,GameUpdates}
