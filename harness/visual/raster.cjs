// Use the target build’s scene graph, geometry and textures. Three.js WebGL
// effects and the DOM HUD are assessed separately in the browser suite.
module.exports=function renderer(T,createCanvas,run){
const geos=new WeakMap(),textures=new WeakMap();
const rgb=c=>[c.r,c.g,c.b], xyz=v=>[v.x,v.y,v.z];
function attribute(a,n){
 if(!a)return;
 if(!a.normalized&&!a.isInterleavedBufferAttribute&&a.itemSize===n&&a.array instanceof Float32Array)return a.array;
 const arr=new Float32Array(a.count*n);
 for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)arr[i*n+k]=a.getComponent(i,k);
 return arr;
}
function geometry(g){
 const a=g.attributes;
 if(!geos.has(g)){
   for(const key of ['normal','color','uv'])if(a[key]&&a[key].count!==a.position.count)throw Error('Invalid attribute '+key);
   geos.set(g,[attribute(a.position,3),attribute(a.normal,3),attribute(a.color,3),attribute(a.uv,2),g.index?new Uint32Array(g.index.array):null]);
 }
 return geos.get(g);
}
function tex(t){
 if(textures.has(t)&&textures.get(t).version===t.version)return textures.get(t);
 const a=t.image;if(!a||!a.width||!a.height)return;
 const c=createCanvas(a.width,a.height); const ctx=c.getContext('2d');ctx.drawImage(a,0,0);
 
 let levels=0,tw=a.width,th=a.height;
 const data=[Buffer.from(ctx.getImageData(0,0,a.width,a.height).data)];
 while(levels<8&&tw>=8&&th>=8){
   tw>>=1;th>>=1;levels++;
   const cc=createCanvas(tw,th),cx=cc.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
   cx.drawImage(c,0,0,tw,th);data.push(Buffer.from(cx.getImageData(0,0,tw,th).data));
 }
 const obj={data:Buffer.concat(data),w:a.width,h:a.height,version:t.version};
 textures.set(t,obj);return obj;
}
return function render(scene,camera,width,height,tag){
 const canvas=createCanvas(width,height);
 const out=canvas.data(),mask=new Uint8Array(width*height);
 camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const gs=[],ts=[],gids=new Map(),tids=new Map(),ds=[],ls=[],hs=[];
 const m=new T.Matrix4(),q=new T.Color(),n=new T.Matrix3(),temp=new T.Vector3();
 let sky=false,hi=new T.Color(0x88c9eb),lo=new T.Color(0xffedce);
 scene.traverseVisible(o=>{
   if(o.isDirectionalLight)ls.push(o);
   if(o.isHemisphereLight)hs.push(o);
   const a=o.material,g=o.geometry;
   if(!o.isMesh||!a||!a.visible||!g?.attributes?.position)return;
   if(a.isShaderMaterial){
      if(a.side===T.BackSide||a.uniforms?.horizon){
       hi=a.uniforms?.zenith?.value??hi;lo=a.uniforms?.horizon?.value??lo;sky=true;
       return;
      }
   }
   if(!gids.has(g)){gids.set(g,gs.length);gs.push(geometry(g))}
   const id=gids.get(g);
   let tid=-1,tw=1,th=1,fx=1,fy=1,dx=0,dy=0;
   if(a.map){
     const t=tex(a.map);if(t){
       if(!tids.has(t)){tids.set(t,ts.length);ts.push(t.data)}
       tid=tids.get(t);tw=t.w;th=t.h;
       fx=a.map.repeat.x;fy=a.map.repeat.y;dx=a.map.offset.x;dy=a.map.offset.y;
       if(a.map.flipY){fy=-fy;dy=1-dy}
     }
   }
   const instances=o.isInstancedMesh?o.count:1;
   for(let i=0;i<instances;i++){
     q.set(0xffffff);
     if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);if(o.instanceColor)o.getColorAt(i,q)}
     else m.copy(o.matrixWorld);
     if(a.color)q.multiply(a.color);
     n.getNormalMatrix(m);
     ds.push([id,tid,tw,th,fx,fy,dx,dy,+o.castShadow,+o.receiveShadow,a.side,+!!a.flatShading,+!!a.vertexColors,+!!(a.isMeshBasicMaterial||a.isShaderMaterial),+a.toneMapped,+a.depthWrite,a.opacity,a.alphaTest,...rgb(q),...(a.emissive?rgb(a.emissive.clone().multiplyScalar(a.emissiveIntensity??1)):[0,0,0]),...m.elements,...n.elements,m.determinant()<0?-1:1, +!!a.transparent, -temp.setFromMatrixPosition(m).applyMatrix4(camera.matrixWorldInverse).z, o.renderOrder||0, +(a.fog!==false),tag(o)]);
   }
 });
 ds.sort((a,b)=>a[50]-b[50]||a[52]-b[52]||(a[50]?-1:1)*(a[51]-b[51]));
 ls.sort((a,b)=>+b.castShadow-(+a.castShadow)||b.intensity-a.intensity);
 const sun = ls[0], rim = ls[1], hem=hs[0], lumin=(light,def)=>light?rgb(light.color.clone().multiplyScalar(light.intensity)) : def;
 const direction=l=>l?l.position.clone().sub(l.target.position).normalize():new T.Vector3(-.4,.66,.6).normalize();
 const ortho=new T.OrthographicCamera(-21,21,21,-21,.01,110);
 if(sun?.shadow?.camera){const s=sun.shadow.camera, d=Math.max(10,s.right);Object.assign(ortho,{left:-d,right:d,top:d,bottom:-d})}
 const at=sun?.target?.position||new T.Vector3();
 ortho.position.copy(direction(sun)).multiplyScalar(55).add(at);ortho.lookAt(at); ortho.updateProjectionMatrix();ortho.updateMatrixWorld();
 const shadow=1536, fog=scene.fog;
 if(!sky&&scene.background?.isColor)hi=lo=scene.background;
 const vp=new T.Matrix4().multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse);
 const config=new Float32Array([width,height,shadow,fog?.density||0,...rgb(fog?.color||lo),...rgb(hi),...rgb(lo),...xyz(direction(sun)),...lumin(sun,[2.6,2.3,2]),...xyz(direction(rim)),...lumin(rim,[.48,.56,.65]),...lumin(hem,[1.27,1.34,1.41]),...(hem?rgb(hem.groundColor.clone().multiplyScalar(hem.intensity)):[.94,.81,.63]),...camera.projectionMatrix.elements,...camera.matrixWorldInverse.elements,...vp.elements, camera.near,camera.far,+!!camera.isPerspectiveCamera,scene.environmentIntensity||.22]);
 const data=new Float32Array(ds.length*55);
 ds.forEach((d,i)=>{
   if(d.length!==55)throw Error('Unexpected draw layout');
   data.set(d,i*55)
 });
 if(!data.every(Number.isFinite)||!config.every(Number.isFinite))throw Error('Non-finite transform or lighting');
 run(out,config,data,gs,ts,mask);
 return {canvas,mask};
}
};
