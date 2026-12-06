// Gera BPMN 2.0 com coordenadas DI e imagens vetoriais a partir do mesmo modelo.
// Uso: node docs/diagramas/gerar-diagramas.cjs <caminho-do-pacote-sharp>
const fs = require('node:fs');
const path = require('node:path');
const sharp = require(process.argv[2] || 'sharp');
const out = __dirname;
const C = { ink:'#1B365D', line:'#53657E', teal:'#008773', tealFill:'#E6F6F2', purple:'#6254D6', purpleFill:'#F0EDFF', pink:'#BF3264', pinkFill:'#FCEBF1', amber:'#9B7200', amberFill:'#FFF7DA', muted:'#526277', border:'#C9D3E0', bg:'#F7F9FC' };
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const attr = s => esc(s).replaceAll('\n','&#10;');
const diagrams=[];
function diagram(slug,title,subtitle,notes,pools){const d={slug,title,subtitle,notes,pools,nodes:[],edges:[]};diagrams.push(d);return d;}
function pool(id,name,y,h,lanes=[]){return {id,name,x:56,y,w:1808,h,lanes:lanes.map(([id,name,y,h])=>({id,name,x:96,y,w:1768,h}))};}
function node(d,id,type,name,x,y,w=220,h=100,lane=null,tone='blue',label=null,process=0){
  const n={id,type,name,x,y,w,h,lane,tone,label,process};d.nodes.push(n);return n;
}
function event(d,id,type,name,cx,cy,lane=null,tone='teal',process=0){return node(d,id,type,name,cx-22,cy-22,44,44,lane,tone,{x:cx-100,y:cy+37,w:200,h:64},process);}
function gate(d,id,name,cx,cy,lane=null,label=null){return node(d,id,'exclusiveGateway',name,cx-32,cy-32,64,64,lane,'amber',label||{x:cx-115,y:cy-110,w:230,h:64});}
function edge(d,from,to,points,name='',label=null){d.edges.push({id:`F_${d.edges.length+1}`,from,to,points,name,label});}

// 01 — Visão executiva: atividades compostas indicam os detalhes dos próximos diagramas.
let d=diagram('01-visao-geral','Fluxo geral do projeto','Do catálogo público à circulação e à gestão dos três Centros.',[
  'Acesso: cadastro, login e senha temporária. Recuperação assistida detalhada no diagrama 05.',
  'A API aplica perfil e Centro. Administrador: três Centros • demais contas: próprio Centro.'
],[pool('G','Espaço de Leitura Digital',210,650)]);
event(d,'inicio','startEvent','Início',200,510);
node(d,'portal','task','Consultar portal\ne catálogo',290,460,210,100);
gate(d,'entrar','Entrar no\nsistema?',570,510,null,{x:485,y:385,w:170,h:65});
node(d,'acesso','subProcess','Acessar conta\ne validar perfil',670,460,230,100,null,'purple');
gate(d,'opcao','Qual operação?',1040,510);
node(d,'biblioteca','subProcess','Biblioteca e circulação\nReserva • retirada • retorno',1240,260,310,110,null,'teal');
node(d,'gestao','subProcess','Gestão do Centro\nCadastros e relatórios',1240,455,310,110,null,'purple');
node(d,'vivo','subProcess','Livro Vivo\nDoação e possível retorno',1240,655,310,110,null,'pink');
event(d,'publico','endEvent','Consulta pública\nconcluída',570,745);
event(d,'fim1','endEvent','Operação\nconcluída',1750,315);
event(d,'fim2','endEvent','Gestão\nconcluída',1750,510);
event(d,'fim3','endEvent','Movimentação\nregistrada',1750,710);
edge(d,'inicio','portal',[[222,510],[290,510]]);
edge(d,'portal','entrar',[[500,510],[538,510]]);
edge(d,'entrar','acesso',[[602,510],[670,510]],'Sim',{x:610,y:475,w:50,h:24});
edge(d,'entrar','publico',[[570,542],[570,723]],'Não',{x:585,y:614,w:55,h:24});
edge(d,'acesso','opcao',[[900,510],[1008,510]]);
edge(d,'opcao','biblioteca',[[1040,478],[1040,315],[1240,315]],'Todos os perfis',{x:1058,y:276,w:180,h:24});
edge(d,'opcao','gestao',[[1072,510],[1240,510]],'Equipe autorizada',{x:1076,y:468,w:160,h:45});
edge(d,'opcao','vivo',[[1040,542],[1040,710],[1240,710]],'Admin. / coord.',{x:1058,y:669,w:180,h:24});
edge(d,'biblioteca','fim1',[[1550,315],[1728,315]]);
edge(d,'gestao','fim2',[[1550,510],[1728,510]]);
edge(d,'vivo','fim3',[[1550,710],[1728,710]]);

// 02 — Fluxo de sucesso e recusas; uma tentativa recusada termina e pode ser reiniciada.
d=diagram('02-acesso-e-perfis','Acesso e permissões','Cadastro público, autenticação e liberação das funções permitidas.',[
  'Cadastro público: Aluno ou Comunidade • Centro e nascimento obrigatórios • senha de 8 a 128 caracteres.',
  'A conta da equipe é cadastrada por responsável autorizado. Esqueceu a senha? Veja o diagrama 05.'
],[pool('A','Acesso ao sistema',210,650,[['pessoa','Pessoa',210,300],['api','Sistema / API',510,350]])]);
event(d,'inicio','startEvent','Início',245,340,'pessoa');
gate(d,'conta','Possui conta?',360,340,'pessoa',{x:265,y:395,w:190,h:40});
node(d,'cadastro','subProcess','Realizar cadastro\npúblico de leitor',485,290,220,100,'pessoa','teal');
node(d,'login','task','Informar e-mail\ne senha',785,290,220,100,'pessoa','teal');
node(d,'autenticar','task','Validar conta\ne senha',785,590,220,100,'api');
gate(d,'valido','Acesso válido?',1115,640,'api');
gate(d,'temporaria','Senha\ntemporária?',1330,640,'api');
node(d,'trocar','task','Trocar senha\ntemporária',1300,290,245,100,'pessoa','teal');
node(d,'liberar','task','Liberar funções\npor perfil e Centro',1590,590,230,100,'api','purple');
event(d,'negado','endEvent','Acesso recusado',1115,785,'api','pink');
event(d,'fim','endEvent','Acesso liberado',1705,785,'api');
edge(d,'inicio','conta',[[267,340],[328,340]]);
edge(d,'conta','cadastro',[[392,340],[485,340]],'Não',{x:414,y:302,w:55,h:25});
edge(d,'cadastro','login',[[705,340],[785,340]]);
edge(d,'conta','login',[[360,308],[360,250],[895,250],[895,290]],'Sim',{x:415,y:220,w:55,h:25});
edge(d,'login','autenticar',[[895,390],[895,590]]);
edge(d,'autenticar','valido',[[1005,640],[1083,640]]);
edge(d,'valido','negado',[[1115,672],[1115,763]],'Não',{x:1130,y:711,w:55,h:25});
edge(d,'valido','temporaria',[[1147,640],[1298,640]],'Sim',{x:1195,y:606,w:55,h:25});
edge(d,'temporaria','trocar',[[1330,608],[1330,465],[1422,465],[1422,390]],'Sim',{x:1345,y:475,w:55,h:25});
edge(d,'temporaria','liberar',[[1362,640],[1590,640]],'Não',{x:1460,y:603,w:55,h:25});
edge(d,'trocar','liberar',[[1545,340],[1705,340],[1705,590]]);
edge(d,'liberar','fim',[[1705,690],[1705,763]]);

// 03 — Circulação resumida; tarefas compostas preservam a legibilidade no slide.
d=diagram('03-reservas-e-emprestimos','Reservas, empréstimos e devoluções','Uma cópia disponível percorre a circulação com rastreabilidade.',[
  'Limite: 10 exemplares entre reservas pendentes e empréstimos abertos • retirada: até reserva + 7 dias.',
  'Regra atual: devolução = reserva + 30 dias. Na devolução: Disponível ou Danificado, conforme a conferência.'
],[pool('C','Circulação do acervo',210,650,[['pessoa','Pessoa',210,180],['api','Sistema / API',390,270],['equipe','Equipe de gestão',660,200]])]);
event(d,'inicio','startEvent','Vínculo pessoal\nativo',240,300,'pessoa');
node(d,'consultar','task','Consultar\na Biblioteca',340,250,220,100,'pessoa','teal');
node(d,'solicitar','task','Selecionar cópia\ne solicitar reserva',650,250,230,100,'pessoa','teal');
node(d,'validar','task','Validar Centro,\nlimite e cópia',650,460,245,110,'api');
gate(d,'elegivel','Reserva\npermitida?',995,515,'api',{x:885,y:400,w:220,h:60});
node(d,'reservar','subProcess','Reservar cópia e\naguardar desfecho',1110,460,250,110,'api','purple');
gate(d,'desfecho','Desfecho da\nreserva',1465,515,'api',{x:1370,y:400,w:190,h:60});
node(d,'cancelar','task','Cancelar / expirar\ne liberar a cópia',1590,460,220,90,'api','pink');
event(d,'recusada','endEvent','Reserva recusada',995,590,'api','pink');
event(d,'liberada','endEvent','Cópia liberada',1700,600,'api');
node(d,'retirar','subProcess','Confirmar retirada\ne iniciar empréstimo',1290,700,250,100,'equipe','purple');
node(d,'devolver','subProcess','Gerir empréstimo\ne devolução',1610,700,220,100,'equipe','teal');
event(d,'fim','endEvent','Circulação\nconcluída',1120,750,'equipe');
edge(d,'inicio','consultar',[[262,300],[340,300]]);
edge(d,'consultar','solicitar',[[560,300],[650,300]]);
edge(d,'solicitar','validar',[[765,350],[765,460]]);
edge(d,'validar','elegivel',[[895,515],[963,515]]);
edge(d,'elegivel','recusada',[[995,547],[995,568]],'Não',{x:1009,y:552,w:55,h:25});
edge(d,'elegivel','reservar',[[1027,515],[1110,515]],'Sim',{x:1045,y:478,w:55,h:25});
edge(d,'reservar','desfecho',[[1360,515],[1433,515]]);
edge(d,'desfecho','cancelar',[[1497,515],[1590,515]],'Cancelada\nou vencida',{x:1488,y:561,w:130,h:55});
edge(d,'cancelar','liberada',[[1700,550],[1700,578]]);
edge(d,'desfecho','retirar',[[1465,547],[1465,650],[1415,650],[1415,700]],'Retirada no prazo',{x:1220,y:617,w:210,h:25});
edge(d,'retirar','devolver',[[1540,750],[1610,750]]);
edge(d,'devolver','fim',[[1720,800],[1720,835],[1230,835],[1230,750],[1142,750]]);

// 04 — Dois processos independentes: doar não obriga o retorno futuro.
d=diagram('04-livro-vivo','Livro Vivo: doação e retorno','Dois processos relacionados pelo exemplar e pelo histórico da transferência.',[
  'Somente administrador e coordenador • cada transferência reúne exemplares de um único Centro.',
  'Modalidade única: Doação • retorno é eventual e pode ser parcial • o histórico de saída é preservado.'
],[pool('D','Registrar doação',210,300),pool('R','Registrar retorno eventual',590,270)]);
event(d,'doar','startEvent','Iniciar doação',220,345,null,'teal',0);
node(d,'selecionar','task','Selecionar cópias\ne informar localidade',320,290,255,110,null,'teal',null,0);
node(d,'conferir','task','Confirmar autorização\ne validar disponibilidade',650,290,275,110,null,'purple',null,0);
gate(d,'permitida','Doação válida?',1025,345,null,{x:925,y:239,w:200,h:35});
node(d,'transferir','task','Registrar transferência\ne baixa automática',1160,290,265,110,null,'pink',null,0);
node(d,'historico','task','Atualizar histórico\ne quantidade doada',1490,290,255,110,null,'purple',null,0);
event(d,'fimdoar','endEvent','Doação\nregistrada',1810,345,null,'teal',0);
event(d,'falha','endEvent','Sem transferência',1025,440,null,'pink',0);
edge(d,'doar','selecionar',[[242,345],[320,345]]);
edge(d,'selecionar','conferir',[[575,345],[650,345]]);
edge(d,'conferir','permitida',[[925,345],[993,345]]);
edge(d,'permitida','transferir',[[1057,345],[1160,345]],'Sim',{x:1080,y:309,w:55,h:25});
edge(d,'permitida','falha',[[1025,377],[1025,418]],'Não',{x:1040,y:386,w:55,h:25});
edge(d,'transferir','historico',[[1425,345],[1490,345]]);
edge(d,'historico','fimdoar',[[1745,345],[1788,345]]);
event(d,'retorno','startEvent','Cópia recebida\nposteriormente',220,715,null,'teal',1);
node(d,'receber','task','Conferir a cópia\nrecebida',320,660,255,110,null,'teal',null,1);
node(d,'identificar','task','Localizar doação\ne selecionar exemplar',650,660,275,110,null,'purple',null,1);
node(d,'registrar','task','Registrar retorno\ne responsável',1080,660,280,110,null,'purple',null,1);
node(d,'disponivel','task','Disponibilizar cópia\nno acervo novamente',1470,660,275,110,null,'teal',null,1);
event(d,'fimretorno','endEvent','Retorno\nregistrado',1810,715,null,'teal',1);
edge(d,'retorno','receber',[[242,715],[320,715]]);
edge(d,'receber','identificar',[[575,715],[650,715]]);
edge(d,'identificar','registrar',[[925,715],[1080,715]]);
edge(d,'registrar','disponivel',[[1360,715],[1470,715]]);
edge(d,'disponivel','fimretorno',[[1745,715],[1788,715]]);

// 05 — Recuperação manual; a mensagem pública não revela a existência da conta.
d=diagram('05-recuperacao-de-acesso','Recuperação assistida de acesso','A equipe confirma a identidade antes de redefinir qualquer senha.',[
  'Sem envio automático de e-mail. Pedido público recebe orientação genérica; só contas elegíveis entram na fila.',
  'Administrador atende todos os Centros. Coordenador atende seu Centro, sem redefinir contas de administrador.'
],[pool('S','Recuperação de senha',210,650,[['pessoa','Pessoa',210,220],['equipe','Responsável',430,220],['api','Sistema / API',650,210]])]);
event(d,'inicio','startEvent','Esqueceu a senha',240,320,'pessoa');
node(d,'solicitar','task','Solicitar recuperação\ninformando e-mail',340,270,255,100,'pessoa','teal');
node(d,'registrar','task','Registrar pedido\ne orientar a pessoa',650,700,280,100,'api','purple');
node(d,'identidade','task','Consultar fila e\nconfirmar identidade',965,470,250,100,'equipe','purple');
gate(d,'confirmada','Identidade\nconfirmada?',1320,520,'equipe',{x:1208,y:435,w:224,h:60});
node(d,'senha','task','Definir e entregar\nsenha temporária',1470,470,275,100,'equipe','purple');
node(d,'revogar','task','Revogar sessões e\nexigir troca da senha',1470,700,275,100,'api');
node(d,'trocar','task','Entrar e trocar\na senha temporária',1470,270,275,100,'pessoa','teal');
event(d,'recusa','endEvent','Não redefinir',1320,590,'equipe','pink');
event(d,'fim','endEvent','Acesso\nrecuperado',1810,320,'pessoa');
edge(d,'inicio','solicitar',[[262,320],[340,320]]);
edge(d,'solicitar','registrar',[[595,320],[790,320],[790,700]]);
edge(d,'registrar','identidade',[[930,750],[1090,750],[1090,570]]);
edge(d,'identidade','confirmada',[[1215,520],[1288,520]]);
edge(d,'confirmada','recusa',[[1320,552],[1320,568]],'Não',{x:1338,y:549,w:55,h:25});
edge(d,'confirmada','senha',[[1352,520],[1470,520]],'Sim',{x:1390,y:484,w:55,h:25});
edge(d,'senha','revogar',[[1607,570],[1607,700]]);
edge(d,'revogar','trocar',[[1745,750],[1780,750],[1780,415],[1607,415],[1607,370]]);
edge(d,'trocar','fim',[[1745,320],[1788,320]]);

function text(s,x,y,size=25,fill=C.ink,anchor='middle',weight=500,lineHeight=size*1.25){
  const lines=String(s).split('\n');
  return `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}">${lines.map((v,i)=>`<tspan x="${x}" dy="${i?lineHeight:0}">${esc(v)}</tspan>`).join('')}</text>`;
}
function label(s,b,size=21){return text(s,b.x+b.w/2,b.y+size,size,C.ink,'middle',500,size*1.18);}
function palette(t){return t==='teal'?[C.tealFill,C.teal]:t==='purple'?[C.purpleFill,C.purple]:t==='pink'?[C.pinkFill,C.pink]:t==='amber'?[C.amberFill,C.amber]:['#EDF3FA',C.ink];}
function shape(n){const [fill,stroke]=palette(n.tone);let v='';
  if(n.type==='startEvent'||n.type==='endEvent')v=`<circle cx="${n.x+22}" cy="${n.y+22}" r="22" fill="${fill}" stroke="${stroke}" stroke-width="${n.type==='endEvent'?5:2.5}"/>`;
  else if(n.type==='exclusiveGateway')v=`<path d="M${n.x+32} ${n.y} L${n.x+64} ${n.y+32} L${n.x+32} ${n.y+64} L${n.x} ${n.y+32}Z" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/><path d="M${n.x+23} ${n.y+23}l18 18 m0 -18l-18 18" fill="none" stroke="${stroke}" stroke-width="3"/>`;
  else{
    v=`<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`;
    const lines=n.name.split('\n').length;
    v+=text(n.name,n.x+n.w/2,n.y+n.h/2-(lines-1)*15+8-(n.type==='subProcess'?6:0),24,C.ink,'middle',500,30);
    if(n.type==='subProcess')v+=`<rect x="${n.x+n.w/2-9}" y="${n.y+n.h-22}" width="18" height="18" fill="white" stroke="${stroke}" stroke-width="1.5"/><path d="M${n.x+n.w/2-5} ${n.y+n.h-13}h10 m-5 -5v10" stroke="${stroke}" stroke-width="1.5"/>`;
  }
  if(n.label)v+=label(n.name,n.label,n.type==='exclusiveGateway'?23:21);
  return v;
}
function svg(d,index){let v=`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><title>${esc(d.title)}</title><desc>${esc(d.subtitle)}</desc><defs><marker id="arrow" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0L10 4L0 8Z" fill="${C.line}"/></marker></defs><rect width="1920" height="1080" fill="white"/>`;
  v+=`<rect x="56" y="48" width="8" height="85" rx="4" fill="${C.teal}"/>`;
  v+=text('INSTITUTO JANELA PARA O MUNDO  /  ESPAÇO DE LEITURA DIGITAL',84,64,17,C.muted,'start',700);
  v+=text(d.title,84,119,44,C.ink,'start',700);
  v+=text(d.subtitle,84,161,24,C.muted,'start');
  v+=`<rect x="1735" y="55" width="129" height="56" rx="14" fill="${C.ink}"/>`+text(`BPMN 0${index+1}`,1799,91,20,'white','middle',700);
  for(const p of d.pools){
    v+=`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="white" stroke="${C.border}" stroke-width="2"/><rect x="${p.x}" y="${p.y}" width="40" height="${p.h}" fill="${C.ink}"/><g transform="translate(${p.x+27},${p.y+p.h/2}) rotate(-90)">${text(p.name,0,0,21,'white','middle',600)}</g>`;
    for(let i=0;i<p.lanes.length;i++){const l=p.lanes[i];v+=`<rect x="${l.x}" y="${l.y}" width="${l.w}" height="${l.h}" fill="${i%2?C.bg:'white'}" stroke="${C.border}" stroke-width="1"/><rect x="${l.x}" y="${l.y}" width="64" height="${l.h}" fill="#EDF1F7"/><g transform="translate(${l.x+40},${l.y+l.h/2}) rotate(-90)">${text(l.name,0,0,21,C.ink,'middle',600)}</g>`;}
  }
  for(const e of d.edges){v+=`<polyline points="${e.points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${C.line}" stroke-width="2.5" stroke-linejoin="round" marker-end="url(#arrow)"/>`;if(e.label)v+=label(e.name,e.label,20);}
  for(const n of d.nodes)v+=shape(n);
  v+=`<line x1="56" y1="896" x2="1864" y2="896" stroke="${C.border}"/>`;
  v+=`<circle cx="76" cy="926" r="12" fill="white" stroke="${C.teal}" stroke-width="2"/>`+text('Início',100,933,19,C.muted,'start');
  v+=`<circle cx="206" cy="926" r="12" fill="white" stroke="${C.teal}" stroke-width="4"/>`+text('Fim',230,933,19,C.muted,'start');
  v+=`<rect x="321" y="914" width="35" height="24" rx="5" fill="#EDF3FA" stroke="${C.ink}" stroke-width="1.5"/>`+text('Atividade',368,933,19,C.muted,'start');
  v+=`<path d="M536 913l13 13-13 13-13-13Z" fill="${C.amberFill}" stroke="${C.amber}" stroke-width="1.5"/>`+text('Decisão exclusiva',560,933,19,C.muted,'start');
  v+=`<rect x="776" y="917" width="18" height="18" fill="white" stroke="${C.purple}"/><path d="M780 926h10m-5-5v10" stroke="${C.purple}"/>`+text('Subprocesso resumido',807,933,19,C.muted,'start');
  v+=text('Cores organizam a leitura; os símbolos definem a notação.',1864,933,19,C.muted,'end');
  v+=text(d.notes[0],56,986,22,C.ink,'start',500);
  v+=text(d.notes[1],56,1024,22,C.muted,'start',500);
  return v+'</svg>';
}
function bpmn(d,index){const prefix=`D${index+1}_`;const id=v=>prefix+v;
  let x=`<?xml version="1.0" encoding="UTF-8"?>\n<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0" id="${id('Definitions')}" targetNamespace="https://espaco-leitura.local/apresentacao">\n<bpmn:collaboration id="${id('Collaboration')}">`;
  for(const p of d.pools)x+=`<bpmn:participant id="${id(p.id)}" name="${attr(p.name)}" processRef="${id('Process_'+p.id)}"/>`;
  x+='</bpmn:collaboration>\n';
  d.pools.forEach((p,pi)=>{
    x+=`<bpmn:process id="${id('Process_'+p.id)}" name="${attr(d.title+' — '+p.name)}" isExecutable="false"><bpmn:documentation>${esc(d.subtitle+' '+d.notes.join(' '))}</bpmn:documentation>`;
    if(p.lanes.length){x+=`<bpmn:laneSet id="${id('Lanes_'+p.id)}">`;for(const l of p.lanes){x+=`<bpmn:lane id="${id(l.id)}" name="${attr(l.name)}">`;for(const n of d.nodes.filter(n=>n.process===pi&&n.lane===l.id))x+=`<bpmn:flowNodeRef>${id(n.id)}</bpmn:flowNodeRef>`;x+='</bpmn:lane>';}x+='</bpmn:laneSet>';}
    for(const n of d.nodes.filter(n=>n.process===pi)){
      x+=`<bpmn:${n.type} id="${id(n.id)}" name="${attr(n.name)}">`;
      for(const e of d.edges.filter(e=>e.to===n.id))x+=`<bpmn:incoming>${id(e.id)}</bpmn:incoming>`;
      for(const e of d.edges.filter(e=>e.from===n.id))x+=`<bpmn:outgoing>${id(e.id)}</bpmn:outgoing>`;
      x+=`</bpmn:${n.type}>`;
    }
    for(const e of d.edges.filter(e=>d.nodes.find(n=>n.id===e.from).process===pi))x+=`<bpmn:sequenceFlow id="${id(e.id)}" sourceRef="${id(e.from)}" targetRef="${id(e.to)}"${e.name?` name="${attr(e.name)}"`:''}/>`;
    x+='</bpmn:process>\n';
  });
  x+=`<bpmndi:BPMNDiagram id="${id('Diagram')}"><bpmndi:BPMNPlane id="${id('Plane')}" bpmnElement="${id('Collaboration')}">`;
  const bounds=o=>`<dc:Bounds x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"/>`;
  for(const p of d.pools){x+=`<bpmndi:BPMNShape id="${id(p.id+'_di')}" bpmnElement="${id(p.id)}" isHorizontal="true">${bounds(p)}</bpmndi:BPMNShape>`;for(const l of p.lanes)x+=`<bpmndi:BPMNShape id="${id(l.id+'_di')}" bpmnElement="${id(l.id)}" isHorizontal="true">${bounds(l)}</bpmndi:BPMNShape>`;}
  for(const n of d.nodes){const [fill,stroke]=palette(n.tone);x+=`<bpmndi:BPMNShape id="${id(n.id+'_di')}" bpmnElement="${id(n.id)}" bioc:fill="${fill}" bioc:stroke="${stroke}"${n.type==='subProcess'?' isExpanded="false"':''}${n.type==='exclusiveGateway'?' isMarkerVisible="true"':''}>${bounds(n)}`;if(n.label)x+=`<bpmndi:BPMNLabel>${bounds(n.label)}</bpmndi:BPMNLabel>`;x+='</bpmndi:BPMNShape>';}
  for(const e of d.edges){x+=`<bpmndi:BPMNEdge id="${id(e.id+'_di')}" bpmnElement="${id(e.id)}">`;for(const [px,py] of e.points)x+=`<di:waypoint x="${px}" y="${py}"/>`;if(e.label)x+=`<bpmndi:BPMNLabel>${bounds(e.label)}</bpmndi:BPMNLabel>`;x+='</bpmndi:BPMNEdge>';}
  return x+'</bpmndi:BPMNPlane></bpmndi:BPMNDiagram></bpmn:definitions>\n';
}
function validate(d){
  const ids=new Set(d.nodes.map(n=>n.id));if(ids.size!==d.nodes.length)throw Error('ID duplicado');
  for(const n of d.nodes){const p=d.pools[n.process];if(!p)throw Error('Processo inexistente');if(n.x<p.x||n.y<p.y||n.x+n.w>p.x+p.w||n.y+n.h>p.y+p.h)throw Error('Elemento fora da piscina: '+n.id);if(n.lane){const l=p.lanes.find(l=>l.id===n.lane);if(!l||n.y<l.y||n.y+n.h>l.y+l.h)throw Error('Elemento fora da raia: '+n.id);}}
  for(const e of d.edges){if(!ids.has(e.from)||!ids.has(e.to))throw Error('Referência inexistente');if(d.nodes.find(n=>n.id===e.from).process!==d.nodes.find(n=>n.id===e.to).process)throw Error('Fluxo de sequência cruzando piscinas');}
  for(const n of d.nodes){const incoming=d.edges.filter(e=>e.to===n.id).length,outgoing=d.edges.filter(e=>e.from===n.id).length;if(n.type==='startEvent'?(incoming||!outgoing):n.type==='endEvent'?(!incoming||outgoing):(!incoming||!outgoing))throw Error('Conexão inválida: '+n.id);}
}
(async()=>{
  for(let i=0;i<diagrams.length;i++){
    const d=diagrams[i];validate(d);const source=svg(d,i);
    fs.writeFileSync(path.join(out,d.slug+'.svg'),source);
    fs.writeFileSync(path.join(out,d.slug+'.bpmn'),bpmn(d,i));
    await sharp(Buffer.from(source),{density:144}).resize(3840,2160).png().withMetadata({density:192}).toFile(path.join(out,d.slug+'-4k.png'));
    await sharp(Buffer.from(source)).resize(1600,900).png().toFile(path.join(out,d.slug+'-preview.png'));
    console.log(d.slug+': BPMN, SVG, PNG 3840 × 2160');
  }
  fs.writeFileSync(path.join(out,'modelo-diagramas.json'),JSON.stringify(diagrams,null,2));
})();
