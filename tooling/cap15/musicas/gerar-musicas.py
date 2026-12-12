#!/usr/bin/env python3
"""Músicas do Ukelson no Cap 15 (Eleven Music), no mesmo formato da Aula 03 da turma 07 (ClassContent).
Uso: python3 tooling/cap15/musicas/gerar-musicas.py [nome ...]   (--so-spec grava só o musicas.json, sem gastar)
Chave: ELEVENLABS_API_KEY no ambiente ou no Keychain. CADA MÚSICA GERADA É COBRADA: só rode com pedido do professor.
Cada música: intro, 2 estrofes, refrão, "canta comigo" longo (o cantor repete o refrão mais baixo, para a turma
cantar junto) e piada final. Grava final/<nome>.mp3 e musicas.json (blocos com tempo, usado pelo montar-clipes.py)."""
import json, os, subprocess, sys, urllib.request, urllib.error, pathlib
AQUI = pathlib.Path(__file__).parent; SAIDA = AQUI / 'final'
ESTILO = ['happy acoustic ukulele pop', 'only one ukulele as accompaniment, nothing else', 'solo ukulele strumming', 'stripped down unplugged',
          'Brazilian Portuguese male vocals', 'playful comedic delivery', 'clear diction', 'catchy singalong chorus', '110 bpm', 'C major']
NAO = ['drums', 'percussion', 'hand claps', 'shaker', 'bass', 'piano', 'strings', 'guitar', 'backing band', 'electric guitar', 'synthesizer', 'sad', 'slow', 'english lyrics']
JUNTO = ['call and response with the audience', 'the singer repeats the hook over and over, softer and quieter than before', 'gentle relaxed vocal leaving room for the crowd to sing', 'shouts "canta comigo" between repetitions']
# (mostra, canta): mostra é a legenda; canta é como a voz precisa ler. Sem "canta", usa o mesmo texto.
M = {
 'cap15-musica-mudanca': dict(titulo='Encaixota, aluga e publica',
   v1=['Minha API mora no notebook,', 'só eu consigo entrar pra ver.', ('Mandei localhost pro colega:', 'Mandei lôcal rôst pro colega:'), 'abriu o dele, e nada de aparecer.'],
   v2=['A caixa leva a API inteira,', 'a sala alugada fica na nuvem,', 'a esteira carrega a cada push,', 'e a vitrine abre a porta pra rua.'],
   refrao='Encaixota, aluga e publica!', fim=['Hoje a sua API sai de casa.', 'E já sai pagando aluguel.']),
 'cap15-musica-caixa': dict(titulo='Lacrou a caixa, roda igual',
   v1=['Na minha máquina funciona,', 'na do colega é só erro.', 'Faltou o Java, faltou a versão,', 'faltou avisar o mundo inteiro.'],
   v2=[('O Dockerfile é a lista da mudança,', 'O Dóquer fáil é a lista da mudança,'), 'a imagem é a caixa lacrada.', 'Vai a API com tudo que ela usa,', 'e a senha fica fora, bem guardada.'],
   refrao='Lacrou a caixa, roda igual!', fim=['Na minha máquina funciona?', 'Ótimo. Agora a gente envia a máquina.']),
 'cap15-musica-porteiro': dict(titulo='Só passa 22 e 8080',
   v1=['Aluguei uma sala lá na nuvem,', 'computador ligado noite e dia.', 'Não cliquei em nada, entreguei a planta,', 'e a sala apareceu, que alegria.'],
   v2=['Na porta da sala tem porteiro,', 'e ele só conhece dois números:', ('22 pra quem tem a chave,', 'vinte e dois pra quem tem a chave,'), ('8080 pra falar com a API.', 'oitenta oitenta pra falar com a API.')],
   refrao=('Só passa 22 e 8080!', 'Só passa vinte e dois e oitenta oitenta!'), fim=['Tentou entrar pela porta errada?', 'O porteiro nem te responde.']),
 'cap15-musica-esteira': dict(titulo='Deu 401, tá no ar',
   v1=['Dei um push e fui pegar café,', 'a esteira carregou a caixa.', 'Pegou as senhas lá no cofre,', 'senha no código ninguém acha.'],
   v2=[('Abri no celular, no 4G:', 'Abri no celular, no quatro gê:'), ('401, levei um susto.', 'quatro zero um, levei um susto.'), 'Não é erro, é a porta trancada:', 'tá no ar e só entra com crachá.'],
   refrao=('Deu 401, tá no ar!', 'Deu quatro zero um, tá no ar!'), fim=['Comemorar um erro, quem diria?', 'Programação é isso aí.']),
 'cap15-musica-sala': dict(titulo='Entregou a sala, parou o relógio',
   v1=['A vitrine brilha lá na Vercel,', 'abriu no celular da minha tia.', 'Mas a sala alugada cobra por hora,', 'dormindo, acordada, noite e dia.'],
   v2=[('No CloudFormation, apaga a stack,', 'No Cláud Formêichon, apaga a stéqui,'), 'espera sumir, confere de novo.', ('A planta continua no GitHub:', 'A planta continua no Guit Hub:'), 'pra subir outra vez, é só pedir.'],
   refrao='Entregou a sala, parou o relógio!', fim=['Esqueceu a sala ligada?', 'A fatura lembra por você.']),
}
most = lambda l: l[0] if isinstance(l, tuple) else l
cant = lambda l: l[1] if isinstance(l, tuple) else l
def blocos(m):
    r = m['refrao']
    return [('intro', 3000, [], '[Intro]', ['instrumental only', 'no singing, no humming']),
            ('verso', 11500, m['v1'], '[Verse 1]\n' + '\n'.join(map(cant, m['v1'])), []),
            ('verso', 11500, m['v2'], '[Verse 2]\n' + '\n'.join(map(cant, m['v2'])), []),
            ('refrao', 8000, [r, r], '[Chorus]\n' + cant(r) + '\n' + cant(r), ['big singalong chorus']),
            ('junto', 26000, [r], '[Singalong]\nCanta comigo!\n' + cant(r) + '\nCanta comigo!\n' + cant(r) + '\nMais uma vez!\n' + cant(r) + '\nSó vocês!\n' + cant(r) + '\n' + cant(r), JUNTO),
            ('fim', 7000, m['fim'], '[Outro]\n' + '\n'.join(map(cant, m['fim'])), ['funny spoken ending, final ukulele strum'])]
spec = {}
for nome, m in M.items():
    t, bl = 0, []
    for tipo, ms, linhas, _, _ in blocos(m):
        bl.append({'tipo': tipo, 's': t / 1000, 'e': (t + ms) / 1000, 'linhas': [most(l) for l in linhas]}); t += ms
    spec[nome] = {'titulo': m['titulo'], 'blocos': bl}
(AQUI / 'musicas.json').write_text(json.dumps(spec, ensure_ascii=False, indent=1))
if '--so-spec' in sys.argv: sys.exit()
key = os.environ.get('ELEVENLABS_API_KEY') or subprocess.run(['security','find-generic-password','-a',os.environ['USER'],'-s','ELEVENLABS_API_KEY','-w'],capture_output=True,text=True).stdout.strip()
assert key, 'Configure ELEVENLABS_API_KEY no ambiente ou no Keychain.'
SAIDA.mkdir(exist_ok=True)
for nome in (sys.argv[1:] or list(M)):
    chunks = [{'text': txt, 'duration_ms': ms, 'positive_styles': ESTILO + extra, 'negative_styles': NAO + (['vocals', 'humming'] if tipo == 'intro' else [])}
              for tipo, ms, _, txt, extra in blocos(M[nome])]
    req = urllib.request.Request('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128',
                                 data=json.dumps({'composition_plan': {'chunks': chunks}, 'model_id': 'music_v2_5'}).encode(),
                                 headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=900) as r: dados = r.read()
    except urllib.error.HTTPError as e:
        print(nome, 'HTTP', e.code, e.read().decode()[:1500]); continue
    (SAIDA / (nome + '.mp3')).write_bytes(dados); print(nome, 'ok', len(dados) // 1024, 'KB', flush=True)
