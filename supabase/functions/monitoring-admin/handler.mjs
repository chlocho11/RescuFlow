class HttpError extends Error {constructor(status,message){super(message);this.status=status;}}
export function createHandler(deps,allowedOrigins=[]) {return async req=>{
 const origin=req.headers.get('origin'); const headers={'Content-Type':'application/json','Cache-Control':'no-store',Vary:'Origin'};
 if(origin&&allowedOrigins.includes(origin))Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'});
 const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!allowedOrigins.includes(origin))return reply(403,{error:'Origin not allowed.'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});if(req.method!=='POST')return reply(405,{error:'Use POST.'});
 try{
  const bearer=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{1,8192})$/);if(!bearer)throw new HttpError(401,'Sign in again.');
  const reader=req.body?.getReader();let size=0;const chunks=[];if(reader)while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>1048576){await reader.cancel();throw new HttpError(413,'Maximum import size is 1 MB.');}chunks.push(part.value);}
  let input;try{const buffer=new Uint8Array(size);let offset=0;for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.length;}input=JSON.parse(new TextDecoder().decode(buffer));}catch{throw new HttpError(400,'Invalid JSON.');}
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if(input?.action==='publish') {
   if(!uuid.test(input.draftId)||!uuid.test(input.commandId)||Object.keys(input).some(k=>!['action','draftId','commandId'].includes(k)))throw new HttpError(400,'Invalid publication command.');
  } else if(!input||!['collect','import'].includes(input.action)||!['water','rainfall','pps'].includes(input.kind)||Object.keys(input).some(k=>!['action','kind',...(input.action==='import'?['payload']:[])].includes(k))||input.action==='import'&&!input.payload)throw new HttpError(400,'Invalid manual source command.');
  let identity;try{identity=await deps.verify(bearer[1]);}catch{throw new HttpError(401,'Sign in again.');}
  const user=await deps.lookup(identity.uid);if(user.localId!==identity.uid||user.disabled||!Number.isFinite(Number(user.validSince||0))||identity.authTime<Number(user.validSince||0))throw new HttpError(401,'Sign in again.');if(!user.emailVerified)throw new HttpError(403,'Verify your email.');
  if(!await deps.isReviewer(identity.uid))throw new HttpError(403,'Admin reviewer access required.');
  if(input.action==='publish') return reply(200,{publication:await deps.publish({p_uid:identity.uid,p_draft_id:input.draftId,p_command_id:input.commandId})});
  await deps.claim(identity.uid,input.kind);
  const previous=await deps.previous(input.kind);
  const payload=input.action==='collect'?await deps.collect(input.kind):input.payload;
  let prepared;try{prepared=deps.prepare(input.kind,payload,previous,{complete:input.action==='collect'&&input.kind==='pps'});}catch(error){if(error.message==='No incoming usable observations; previous snapshot preserved'&&input.action==='collect'){const reason=payload.stations?.find(row=>row.reason)?.reason;const code=typeof reason==='string'&&reason.match(/^Source unavailable \((TLS|TIMEOUT|JSON|NETWORK_OR_FORMAT|HTTP \d{3})\)$/)?.[1];if(code)throw new HttpError(503,`Source connection unavailable (${code}). Previous publication preserved.`);}const reasons={'Invalid timestamp':'Source time could not be verified.','Observation postdates retrieval':'Source observation is newer than its retrieval time.','No incoming usable observations; previous snapshot preserved':'The source returned no usable readings.','Station identity mismatch':'Source station identity did not match.','Invalid thresholds':'Source thresholds could not be verified.'};throw new HttpError(400,(reasons[error.message]||'Source snapshot failed validation.')+' Previous publication preserved.');}
  const draft=await deps.stage({p_uid:identity.uid,p_kind:input.kind,p_payload:prepared.payload,p_readings:prepared.readings,p_report:prepared.report,p_complete:input.action==='collect'&&input.kind==='pps'&&prepared.complete===true});
  return reply(200,{draft});
 }catch(error){if(/^(TLS|TIMEOUT|JSON|NETWORK_OR_FORMAT|HTTP \d{3})$/.test(error.sourceCode||''))return reply(503,{error:`Source connection unavailable (${error.sourceCode}). Previous publication preserved.`});if(error.status===429){headers['Retry-After']='60';return reply(429,{error:'Please wait before preparing another snapshot.',retryAfterSeconds:60});}return reply(error.status||503,{error:error.status?error.message:'Monitoring preparation unavailable. Previous publication preserved.'});}
};}
