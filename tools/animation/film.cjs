// Regenerate the licensed pmndrs fragment and matching defines after a dependency upgrade.
const fs=require('node:fs'),path=require('node:path')
const source=path.resolve(__dirname,'../../Canopy/Source/src/lighting.js')
const {ToneMappingEffect,ToneMappingMode}=require('postprocessing')
const effect=new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})
const license=fs.readFileSync(path.join(__dirname,'node_modules/postprocessing/LICENSE.md'),'utf8')
const marker='// START GENERATED ACES'
const text=fs.readFileSync(source,'utf8').split(marker)[0].trimEnd()
const defines=Array.from(effect.defines,([key,value])=>'#define '+key+' '+value).join('\n')
const fragment=defines+'\n'+effect.fragmentShader+'\n'
fs.writeFileSync(source,text+'\n'+marker+'\n/* pmndrs postprocessing 6.39.6 ToneMappingEffect (Zlib)\nAdapted to the combined Canopy film resolve.\n'+license+'\n*/\n'+
 'grade.fragmentShader='+JSON.stringify(fragment)+'+grade.fragmentShader\n')
effect.dispose()
