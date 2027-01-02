import { spawn } from 'node:child_process';
import { mkdtemp,rmdir,unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { InputError } from './store.mjs';

const publishedBranch='refs/heads/gh-pages';
const trackingBranch='refs/remotes/origin/gh-pages';

function git(args,{index,input}={}) {
  return new Promise((resolve,reject)=>{
    const processEnv={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'};
    if (index) processEnv.GIT_INDEX_FILE=index;
    const child=spawn('git',args,{env:processEnv,windowsHide:true,stdio:['pipe','pipe','ignore'],signal:AbortSignal.timeout(20000)});
    let output='';
    child.stdout.setEncoding('utf8').on('data',part=>{output+=part;});
    child.stdin.on('error',()=>{});
    child.once('error',reject);
    child.once('close',code=>code===0 ? resolve(output.trim()) : reject(new Error('Git завершил команду с ошибкой.')));
    child.stdin.end(input);
  });
}

export function pagesPublisher(catalog,botName) {
  let busy=false;
  return async()=>{
    if (busy) throw new InputError('Публикация уже идёт.',409);
    const username=botName();
    if (!/^[\w]{5,32}$/.test(username)) throw new InputError('Дождитесь подключения к Telegram и повторите публикацию.',503);
    busy=true;
    let work;
    try {
      await git(['fetch','--no-tags','origin',publishedBranch+':'+trackingBranch]);
      const parent=await git(['rev-parse',trackingBranch]);
      const before=JSON.parse(await git(['show',parent+':runtime.json']));
      const current=catalog();
      const next={
        ...before,mode:'connected',botName:username,
        catalog:{brand:current.brand,programs:current.programs,plans:current.plans,promotions:current.promotions,teachers:current.teachers,trialDiscount:current.trialDiscount}
      };
      if (isDeepStrictEqual(before,next)) return false;
      work=await mkdtemp(join(tmpdir(),'school-pages-'));
      const index=join(work,'index');
      await git(['read-tree',parent],{index});
      const object=await git(['hash-object','-w','--stdin'],{input:JSON.stringify(next)+'\n'});
      await git(['update-index','--cacheinfo','100644,'+object+',runtime.json'],{index});
      const tree=await git(['write-tree'],{index});
      const commit=await git(['-c','user.name=Online School','-c','user.email=school-publisher@users.noreply.github.com','commit-tree',tree,'-p',parent,'-m','Update public school catalog']);
      await git(['push','origin',commit+':'+publishedBranch]);
      return true;
    } catch {
      throw new InputError('Не удалось опубликовать изменения. Проверьте подключение к GitHub и повторите.',503);
    } finally {
      busy=false;
      if (work) {
        await unlink(join(work,'index')).catch(()=>{});
        await rmdir(work).catch(()=>{});
      }
    }
  };
}
