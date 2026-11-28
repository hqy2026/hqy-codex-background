import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { sharedDisplay, saveSharedDisplay, displayTheme, displayConfig } from '../build/shared/core/display-settings.mjs';
import { parameters, themeDetails } from '../build/shared/core/theme-model.mjs';
import { editTheme } from '../build/shared/core/theme-edit.mjs';
import { themeFingerprint } from '../build/shared/core/theme-fingerprint.mjs';
import { mergedPreset } from '../build/shared/platforms/local-library.mjs';
import { parseThemePatch, parseRequest, PROTOCOL } from '../build/shared/contracts/manager.mjs';
const hasCode = code => error => error.code === code;
async function fixture(t) {
 const root = await mkdtemp(path.join(os.tmpdir(),'dreamskin-shared-display-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const dir = path.join(root,'themes','sample'); await mkdir(dir,{recursive:true});
 const config = {schemaVersion:1,id:'sample',name:'Fixture',image:'art.png',parameterScope:'shared',art:{shellOpacity:0.82,zoom:1.5,focusX:0.2},palette:{accent:'#123456'}};
 const bytes=Buffer.from(JSON.stringify(config)),file=path.join(dir,'theme.json');
 await writeFile(file,bytes); await writeFile(path.join(dir,'art.png'),Buffer.from('isolated media'));
 const local={ref:{source:'saved',id:'sample'},config,revisionInputs:[bytes],revisionFiles:[{file,root:dir,bytes}],mediaPath:path.join(dir,'art.png'),mediaRoot:dir,cssPath:null,catalogOrder:0,modifiedAt:null};
 return {root,local,file,bytes};
}
test('common changes propagate to common wallpapers while dedicated values and legacy defaults stay independent',async t=>{
 const {root,local,file,bytes}=await fixture(t), empty=await sharedDisplay(root);
 const legacy={...local,config:{...local.config,parameterScope:undefined}};
 const dedicated={...local,config:{...local.config,parameterScope:'wallpaper'}};
 const oldDedicated=await themeDetails(dedicated),oldShared=await themeDetails(displayTheme(local,empty,root,'windows'));
 assert.equal((await themeDetails(legacy)).parameterScope,'wallpaper');
 assert.equal(oldShared.storedParameters.shellOpacity,0.82);
 assert.equal(oldShared.previewParameters.shellOpacity,0.58);
 assert.equal(oldShared.previewParameters.zoom,1);
 assert.equal(oldShared.previewParameters.accent,null);
 const saved=await saveSharedDisplay(root,{shellOpacity:0.26,zoom:1.2,framingEnabled:true,playbackRate:1.25},empty.revision,'windows');
 const projected=displayTheme(local,await sharedDisplay(root),root,'windows'),fresh=await themeDetails(projected);
 assert.equal(fresh.previewParameters.shellOpacity,0.26);assert.equal(fresh.previewParameters.zoom,1.2);
 assert.equal(fresh.storedParameters.shellOpacity,0.82);assert.notEqual(fresh.revision,oldShared.revision);
 assert.deepEqual(await readFile(file),bytes);
 assert.equal((await themeDetails(displayTheme(dedicated,await sharedDisplay(root),root,'windows'))).revision,oldDedicated.revision);
 const restored=editTheme(projected.originalConfig,{parameterScope:'wallpaper'},'windows');
 assert.equal(parameters(restored).preview.shellOpacity,0.82);assert.equal(parameters(restored).preview.zoom,1.5);
 const reset=await saveSharedDisplay(root,{shellOpacity:null},saved.revision,'windows');
 assert.equal(parameters(displayConfig(local.config,reset.parameters,'windows')).preview.shellOpacity,0.58);
 assert.equal(reset.parameters.playbackRate,1.25);
});
test('same-version common writes serialize and stale writes cannot overwrite a newer save',async t=>{
 const {root}=await fixture(t),initial=await sharedDisplay(root);
 const results=await Promise.allSettled([saveSharedDisplay(root,{shellOpacity:0.2},initial.revision,'windows'),saveSharedDisplay(root,{shellOpacity:0.7},initial.revision,'windows')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const failure=results.find(r=>r.status==='rejected');assert.equal(failure.reason.code,'THEME_CHANGED');
 const now=await sharedDisplay(root);assert.equal(now.parameters.shellOpacity,0.2);
 await assert.rejects(saveSharedDisplay(root,{zoom:1.4},initial.revision,'windows'),hasCode('THEME_CHANGED'));
 const next=await saveSharedDisplay(root,{zoom:1.4},now.revision,'windows');assert.equal(next.parameters.shellOpacity,0.2);assert.equal(next.parameters.zoom,1.4);
});
test('common file changes invalidate captured publication dependencies including first creation',async t=>{
 const {root,local}=await fixture(t),old=displayTheme(local,await sharedDisplay(root),root,'windows');
 await saveSharedDisplay(root,{shellOpacity:0.3},(await sharedDisplay(root)).revision,'windows');
 await assert.rejects(themeDetails(old),hasCode('THEME_CHANGED'));
 const current=displayTheme(local,await sharedDisplay(root),root,'windows');assert.equal((await themeDetails(current)).previewParameters.shellOpacity,0.3);
});
test('scope and common API reject invalid values and retain dedicated fingerprint compatibility',()=>{
 const req=(method,params)=>({protocol:PROTOCOL,kind:'request',requestId:'test',method,params});
 assert.equal(parseRequest(req('display.get',{})).method,'display.get');
 assert.equal(parseRequest(req('display.update',{expectedRevision:'a'.repeat(64),parameters:{shellOpacity:0}})).params.parameters.shellOpacity,0);
 for(const params of [{expectedRevision:'x',parameters:{zoom:1}},{expectedRevision:'a'.repeat(64),parameters:{}},{expectedRevision:'a'.repeat(64),parameters:{shellOpacity:2}},{expectedRevision:'a'.repeat(64),parameters:{parameterScope:'shared'}}]) assert.throws(()=>parseRequest(req('display.update',params)));
 assert.throws(()=>parseThemePatch({parameterScope:'global'}));
 const config={schemaVersion:1,id:'sample',name:'Sample',image:'art.png',art:{shellOpacity:0.8}},media=Buffer.from('fixture');
 assert.equal(themeFingerprint(config,media,null),themeFingerprint({...config,parameterScope:'wallpaper'},media,null));
 assert.notEqual(themeFingerprint(config,media,null),themeFingerprint({...config,parameterScope:'shared'},media,null));
});
test('preset overrides retain scope and preserve the original dedicated values',async t=>{
 const {root,local}=await fixture(t);await mkdir(path.join(root,'preset-settings'));
 const preset={...local,ref:{source:'preset',id:'preset-fixture'},config:{...local.config,id:'preset-fixture',parameterScope:undefined}};
 await writeFile(path.join(root,'preset-settings','preset-fixture.json'),JSON.stringify({schemaVersion:1,appearance:'auto',parameterScope:'shared',art:{shellOpacity:0.82,zoom:1.5},accent:'#123456'}));
 const merged=await mergedPreset(preset,root);assert.equal(merged.config.parameterScope,'shared');
 assert.equal(merged.config.art.shellOpacity,0.82);
 const common=await sharedDisplay(root);const projected=displayTheme(merged,common,root,'windows');
 assert.equal(parameters(projected.config).preview.shellOpacity,0.58);assert.equal(parameters(projected.originalConfig).stored.shellOpacity,0.82);
});

test('resume publication takes the latest common settings without altering paused media or dedicated values', {skip:process.platform!=='win32'}, async t=>{
 const {root,local}=await fixture(t),localApp=path.join(root,'local'),state=path.join(localApp,'CodexDreamSkin'),active=path.join(state,'active-theme');
 await mkdir(active,{recursive:true});
 await writeFile(path.join(active,'theme.json'),JSON.stringify(local.config));await writeFile(path.join(active,'art.png'),'isolated media');
 const {activeTheme}=await import('../build/shared/core/active-theme.mjs');
 const before=await themeDetails(await activeTheme(state,'windows'));
 const initial=await sharedDisplay(state);await saveSharedDisplay(state,{shellOpacity:0.24,playbackRate:1.4},initial.revision,'windows');
 const {randomUUID}=await import('node:crypto');const requestId=randomUUID(),requests=path.join(state,'manager-operations','requests');await mkdir(requests,{recursive:true});
 const request=path.join(requests,requestId+'.json');await writeFile(request,JSON.stringify({source:'active',runtimeCommand:{method:'skin.resume'},theme:before.ref,expectedRevision:before.revision}));
 const {spawn}=await import('node:child_process');
 const result=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[path.resolve(import.meta.dirname,'../build/shared/core/apply-worker.mjs'),'prepare',path.resolve(import.meta.dirname,'..'),request],{env:{...process.env,LOCALAPPDATA:localApp},windowsHide:true});let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.once('error',reject);p.once('close',code=>resolve({code,out,err}));});
 assert.equal(result.code,0,JSON.stringify(result));const prepared=JSON.parse(result.out);
 const candidate=JSON.parse(await readFile(path.join(prepared.directory,'theme.json'),'utf8'));
 assert.equal(candidate.art.shellOpacity,0.24);assert.equal(candidate.art.playbackRate,1.4);assert.equal(candidate.parameterScope,'shared');
 assert.equal(JSON.parse(await readFile(path.join(active,'theme.json'),'utf8')).art.shellOpacity,0.82);
 assert.equal(await readFile(path.join(prepared.directory,'background.png'),'utf8'),'isolated media');
});

test('real library worker switches scheme and synchronizes paused snapshots without overwriting dedicated parameters',{skip:process.platform!=='win32'},async t=>{
 const {root,local}=await fixture(t),localApp=path.join(root,'local'),state=path.join(localApp,'CodexDreamSkin'),dir=path.join(state,'themes','sample'),active=path.join(state,'active-theme');
 await mkdir(dir,{recursive:true});await mkdir(active,{recursive:true});
 for(const d of [dir,active]){await writeFile(path.join(d,'theme.json'),JSON.stringify(local.config));await writeFile(path.join(d,'art.png'),'isolated media');}
 await writeFile(path.join(state,'paused'),'1');
 const initial=await sharedDisplay(state);await saveSharedDisplay(state,{shellOpacity:0.24},initial.revision,'windows');
 const {readLocalTheme}=await import('../build/shared/core/local-files.mjs');const {OperationStore}=await import('../build/shared/core/operation-store.mjs');const {randomUUID}=await import('node:crypto');const {spawn}=await import('node:child_process');
 async function details(){const l=await readLocalTheme(dir,'saved',0);return themeDetails(displayTheme(l,await sharedDisplay(state),state,'windows'));}
 for(const scope of ['wallpaper','shared','wallpaper']){
 const before=await details(),id=randomUUID()+':'+randomUUID(),stamp=new Date().toISOString();
 const command={method:'themes.update',params:{operationId:id,theme:before.ref,expectedRevision:before.revision,patch:{parameterScope:scope}}};
 await new OperationStore(state).create({schemaVersion:1,requestDigest:'a'.repeat(64),preflight:null,operation:{id,method:command.method,state:'running',theme:before.ref,expectedRevision:before.revision,committedRevision:null,resultRevision:null,resultTheme:null,effects:{themeCommitted:false,rendererApplied:false,codexRestarted:false,libraryChanged:false},startedAt:stamp,updatedAt:stamp,stage:'fixture',error:null,confirmation:null}});
 const requests=path.join(state,'manager-operations','library-requests');await mkdir(requests,{recursive:true});const file=path.join(requests,randomUUID()+'.json');await writeFile(file,JSON.stringify({schemaVersion:1,command}));
 const result=await new Promise((resolve,reject)=>{const p=spawn(process.execPath,[path.resolve(import.meta.dirname,'../build/shared/core/library-worker.mjs'),path.resolve(import.meta.dirname,'..'),file],{env:{...process.env,LOCALAPPDATA:localApp,CODEX_MANAGER_LIBRARY_LOCK_HELD:'1'},windowsHide:true});let out='',err='';p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);p.once('error',reject);p.once('close',code=>resolve({code,out,err}));});
 assert.equal(result.code,0,JSON.stringify(result));const outcome=JSON.parse(result.out);assert.equal(outcome.error,null,JSON.stringify(outcome));
 const stored=JSON.parse(await readFile(path.join(dir,'theme.json'),'utf8')),snapshot=JSON.parse(await readFile(path.join(active,'theme.json'),'utf8'));
 assert.equal(stored.art.shellOpacity,0.82);assert.equal(stored.parameterScope,scope);assert.equal(snapshot.parameterScope,scope);
 assert.equal(snapshot.art.shellOpacity,scope==='shared'?0.24:0.82);assert.equal((await details()).revision,outcome.resultRevision);
 }
});
