const { execFileSync } = require('node:child_process');
const { executable } = require('../supabase/scripts/cloud.cjs');
if(process.argv[2]!=='--confirm-rescuflow')throw Error('Explicit project confirmation required.');
try {
 const result=execFileSync(executable(),['functions','deploy','citizen-push','--remote=hakzfybequdjnkczexhy','--use-api','--yes'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:120000});
 console.log(result);
}catch(error){console.error(error.stdout?.toString() || error.stderr?.toString() || 'Sender deployment failed');process.exitCode=1;}
