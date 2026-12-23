// Room contact shading is local to the material, with no per-frame texture upload.
function stainShader(shader){
 shader.vertexShader='varying vec3 support;\n'+shader.vertexShader.replace('#include <project_vertex>','support=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
 shader.fragmentShader='varying vec3 support;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','vec3 substrate=diffuseColor.rgb;\n#include <roughnessmap_fragment>')
}
// The merged structures retain their building-local coordinates. Use them
// to shade soft contact around large furnishings and damp wall edges.
function roomLight(shader){
shader.vertexShader='varying vec3 roomP;\n'+shader.vertexShader.replace('#include <project_vertex>','roomP=position;\n#include <project_vertex>')
shader.fragmentShader='varying vec3 roomP;\n'+shader.fragmentShader.replace('vec3 substrate=diffuseColor.rgb;',`
vec3 origin=support-roomP;
if(abs(origin.x)>12. && abs(origin.x)<35. && abs(origin.z)<15.){
vec2 p=roomP.xz;
bool cell=abs(origin.x)<20. && origin.x*origin.z>0.;
float apron=abs(abs(p.x)-3.71);
float wall=min(apron,abs(abs(p.y)-2.905));
if(abs(p.x)<.71&&p.y>2.6)wall=length(vec2(.71-abs(p.x),p.y-3.));
if(cell&&p.y<-.3)wall=min(wall,abs(p.x));
float edge=1.-smoothstep(.02,.51,wall);
float foot=1.-smoothstep(-.04,.37,roomP.y);
float soilLine=1.-smoothstep(.014,.3,roomP.y+.12*diffuseColor.r+.028*sin(p.x*17.+p.y*25.));
float upper=smoothstep(2.29,2.77,roomP.y)*(1.-smoothstep(2.8,3.08,roomP.y));
float bed=length((vec2(cell?abs(p.x):p.x,p.y)-vec2(cell?2.79:2.94,cell?-1.65:-1.44))/vec2(.73,1.45));
float desk=length((p-(cell?vec2(-2.58,2.082):vec2(-.451,-2.33)))/(cell?vec2(1.33,.83):vec2(2.18,.8)));
float crate=length((p-vec2(cell?2.87:2.61,2.))/vec2(.82,.59));
float furnishings=1.-smoothstep(.33,1.14,min(min(bed,desk),crate));
diffuseColor.rgb*=1.-.42*edge*foot-.45*furnishings*foot-.19*upper*edge;
diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.7,.55),soilLine*edge);
}
vec3 substrate=diffuseColor.rgb;`)}
function stainable(mat,room=false){
mat.onBeforeCompile=shader=>{BuildFinish.apply(shader,mat);stainShader(shader);if(room)roomLight(shader);if(mat.userData.real)Real.wire(shader,mat)}
mat.customProgramCacheKey=()=>(room?'room':'rock')+(mat.userData.aged?'-aged':'')+(mat.userData.real?Real.key(mat):'')
return mat}
