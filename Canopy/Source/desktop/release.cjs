'use strict'
// Build, sign and publish a Canopy update. Run on the Mac that holds the key.
//
//   node desktop/release.cjs 2.8.1                      build and sign only (Releases/2.8.1)
//   node desktop/release.cjs 2.8.1 --publish --notes "What changed"
//
// Publishing creates a public GitHub release. Every copy from 2.8.0 on finds it
// at launch or with the Update button. Updates replace the game page only, so a
// change to main.cjs, preload.cjs, updater.cjs or Electron needs a new install.
// Every release carries a Mac and a Windows download for people who need that.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createHash}=require('node:crypto')
const {execFileSync}=require('node:child_process')
const {publish}=require('./publish.cjs')
const {compare,filename}=require('./updater.cjs')
const source=path.resolve(__dirname,'..'),root=path.resolve(source,'../..'),repo='Infuge532/Canopy'
const args=process.argv.slice(2),version=args[0],send=args.includes('--publish')
const option=name=>{const i=args.indexOf(name);return i<0?'':args[i+1]||''}
const run=(cmd,list,opts={})=>execFileSync(cmd,list,{cwd:source,stdio:'inherit',...opts})
const json=f=>JSON.parse(fs.readFileSync(f,'utf8'))

const appFiles=['icon.png','main.cjs','preload.cjs','updater.cjs','update-public.pem','package.json']
// A Mac disk image, made from an installed Canopy so no runtime download is needed.
function dmg(out){
  const shell=option('--shell')||'/Applications/Canopy.app'
  if(process.platform!=='darwin'||!fs.existsSync(shell)){console.log('No Mac app at '+shell+', so no disk image was made.');return null}
  const stage=fs.mkdtempSync(path.join(os.tmpdir(),'canopy-dmg-')),app=path.join(stage,'Canopy.app')
  try{
    run('ditto',[shell,app])
    const runtime=fs.readFileSync(path.join(app,'Contents/Resources/version'),'utf8').trim().replace(/^v/,'')
    if(runtime!=='45.7.0')throw Error('Expected Electron 45.7.0 in '+shell+', found '+runtime)
    const game=path.join(app,'Contents/Resources/app')
    fs.rmSync(game,{recursive:true});fs.mkdirSync(game)
    for(const n of appFiles)fs.copyFileSync(path.join(__dirname,n),path.join(game,n))
    fs.copyFileSync(path.join(source,'../Canopy.html'),path.join(game,'Canopy.html'))
    for(const k of ['CFBundleVersion','CFBundleShortVersionString'])run('plutil',['-replace',k,'-string',version,path.join(app,'Contents/Info.plist')])
    run('xattr',['-cr',app])
    fs.symlinkSync('/Applications',path.join(stage,'Applications'))
    const file=path.join(out,'Canopy-'+version+'-Mac-Universal.dmg')
    run('hdiutil',['create','-quiet','-ov','-volname','Canopy','-srcfolder',stage,'-format','UDZO',file])
    return file
  }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
// The Windows download. The runtime comes from our own 2.8.0 Windows release,
// pinned by hash, with the game folder replaced.
const winBase={tag:'v2.8.0',file:'Canopy-2.8.0-Windows-x64.zip',folder:'Canopy 2.8.0',sha256:'494f48b48d34af16dc9689200459edf0474f81b69a314181fa4341a4868f7d4c'}
function windows(out){
  const cache=path.join(source,'cache'),base=path.join(cache,winBase.file)
  if(!fs.existsSync(base))run('gh',['release','download',winBase.tag,'-R',repo,'-p',winBase.file,'-D',cache])
  if(createHash('sha256').update(fs.readFileSync(base)).digest('hex')!==winBase.sha256)throw Error('Wrong checksum, delete and retry: '+base)
  const stage=fs.mkdtempSync(path.join(os.tmpdir(),'canopy-win-'))
  try{
    run('unzip',['-q',base,'-d',stage])
    const folder=path.join(stage,'Canopy'),game=path.join(folder,'resources/app')
    fs.renameSync(path.join(stage,winBase.folder),folder)
    // No version in the name: updates change the game inside, not this file.
    fs.renameSync(path.join(folder,winBase.folder+'.exe'),path.join(folder,'Canopy.exe'))
    fs.rmSync(game,{recursive:true});fs.mkdirSync(game)
    for(const n of appFiles)fs.copyFileSync(path.join(__dirname,n),path.join(game,n))
    fs.copyFileSync(path.join(source,'../Canopy.html'),path.join(game,'Canopy.html'))
    fs.writeFileSync(path.join(folder,'Start here.txt'),[
      'Canopy '+version,'',
      '1. Close any older Canopy window.',
      '2. If you are looking at this inside the ZIP, go back, right-click the ZIP and choose Extract All.',
      '3. Open the extracted Canopy folder and double-click Canopy.exe. Keep the other files next to it.',
      '4. Delete older Canopy folders so you do not open an old version by mistake.','',
      'Later updates: press Update in the game, then Restart to update.',''].join('\r\n'))
    const file=path.join(out,'Canopy-'+version+'-Windows-x64.zip')
    run('zip',['-q','-r','-X','-3',file,'Canopy'],{cwd:stage})
    run('unzip',['-tqq',file])
    return file
  }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
async function main(){
  compare(version,'0.0.0')
  const files=['package.json','desktop/package.json'].map(f=>path.join(source,f))
  if(compare(version,json(files[0]).version)<0)throw Error('Choose a version above '+json(files[0]).version)
  if(send&&!option('--notes'))throw Error('Add --notes "What changed".')
  if(send){
    const tags=execFileSync('gh',['release','list','-R',repo,'--limit','100','--json','tagName','-q','.[].tagName'],{encoding:'utf8'}).split('\n').filter(t=>/^v\d+\.\d+\.\d+$/.test(t))
    for(const t of tags)if(compare(version,t.slice(1))<=0)throw Error('Already released '+t+'. Choose a higher version.')
  }
  for(const f of files){
    const text=fs.readFileSync(f,'utf8')
    fs.writeFileSync(f,text.replace(/("version"\s*:\s*")[^"]+/,(_,a)=>a+version))
  }
  run(process.execPath,['build.cjs'])
  const page=fs.readFileSync(path.join(source,'../Canopy.html'))
  fs.writeFileSync(path.join(source,'release.sha256'),createHash('sha256').update(page).digest('hex')+'\n')
  run(process.execPath,['verify-build.cjs'])
  const out=path.join(root,'Releases',version)
  fs.rmSync(out,{recursive:true,force:true})
  const m=await publish(version,out)
  const image=args.includes('--no-dmg')?null:dmg(out)
  const win=windows(out)
  console.log('Signed '+version+' in '+out)
  if(!send)return console.log('Not published. Add --publish to release it.')
  // gh uploads every file before the release becomes visible as the latest one.
  run('gh',['release','create','v'+version,'-R',repo,'--title','Canopy '+version,'--notes',option('--notes'),'--latest',
    path.join(out,'manifest.json'),path.join(out,filename(m)),win,...(image?[image]:[])])
  console.log('Published. Installed copies will find '+version+'.')
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
