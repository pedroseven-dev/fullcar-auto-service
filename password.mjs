import {randomBytes,scryptSync} from 'node:crypto';
const password=randomBytes(24).toString('base64url');
const salt=randomBytes(16);
console.log('Senha do painel (guarde em um gerenciador): '+password);
console.log('ADMIN_PASSWORD_HASH='+salt.toString('hex')+':'+scryptSync(password,salt,64).toString('hex'));
