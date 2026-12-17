const fs=require('fs'),sharp=require('sharp')
module.exports=async function(assets){
const source='forest/'
for(let n of ['weathered_planks','wooden_rough_planks','rusty_corrugated_iron','concrete_wall_007','cracked_concrete_wall','hessian_380']){
for(let slot of ['diff','nor_gl']){
let file=n+'_'+slot+'_1k'
assets[file]='data:image/jpeg;base64,'+fs.readFileSync(source+file+'.jpg').toString('base64')}}
for(let name of ['old_military_crate','wooden_lantern_01','WoodenChair_01','wooden_stool_01']){
let g=JSON.parse(fs.readFileSync(source+name+'.gltf'))
for(let buf of g.buffers)buf.uri='data:application/octet-stream;base64,'+fs.readFileSync(source+buf.uri).toString('base64')
for(let img of g.images){
let file=source+img.uri.split('/').pop(),data=fs.existsSync(file)?await sharp(file).resize(768).jpeg({quality:88}).toBuffer():await sharp({create:{width:2,height:2,channels:3,background:'#e8e8e8'}}).jpeg().toBuffer()
img.uri='data:image/jpeg;base64,'+data.toString('base64')}
assets[name]=Buffer.from(JSON.stringify(g)).toString('base64')
}}
