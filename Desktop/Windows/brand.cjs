
const fs=require('node:fs');
const {NtExecutable,NtExecutableResource}=require('pe-library');
const {Resource,Data}=require('resedit');
const [, ,base,icon,target]=process.argv;
const exe=NtExecutable.from(fs.readFileSync(base),{ignoreCert:true});
const res=NtExecutableResource.from(exe);
const artwork=Data.IconFile.from(fs.readFileSync(icon)).icons.map(item=>item.data);
const groups=Resource.IconGroupEntry.fromEntries(res.entries);
for(const g of groups)Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,artwork);
const versions=Resource.VersionInfo.fromEntries(res.entries);
for(const vi of versions){
 vi.setFileVersion(1,0,0,0,1033);vi.setProductVersion(1,0,0,0,1033);
 const lang=vi.getAllLanguagesForStringValues();
 for(const l of lang)vi.setStringValues(l,{FileDescription:'Art Tycoon',ProductName:'Art Tycoon',InternalName:'Art Tycoon',OriginalFilename:'Art Tycoon.exe',CompanyName:'',LegalCopyright:''});
 vi.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
fs.writeFileSync(target,Buffer.from(exe.generate()));
const check=NtExecutableResource.from(NtExecutable.from(fs.readFileSync(target)));
if(!groups.length||!Resource.VersionInfo.fromEntries(check.entries).length)throw Error('No Windows resources.');
console.log('Checked '+groups.length+' icon groups, '+versions.length+' version resources.');
