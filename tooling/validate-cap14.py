#!/usr/bin/env python3
"""Valida a API do Cap 14 (Spring Security + JWT + roles) pelo comportamento.

Sobe um PostgreSQL descartável no Docker, empacota o projeto, sobe a API e percorre a
matriz de permissões do capítulo. É o mesmo teste que o aluno faz à mão no termo de aceite.

    python3 tooling/validate-cap14.py --etapa 4
    python3 tooling/validate-cap14.py --projeto /caminho/da/api --etapa 2

Etapas (estado esperado DEPOIS de cada passo do capítulo):
    0  só a dependência do Spring Security (passo na mão): tudo responde 401
    1  prompt 1: registro com senha em hash; rotas liberadas
    2  prompt 2: login devolve JWT; rotas liberadas
    3  prompt 3: token obrigatório; sem regras por role
    4  prompt 4: matriz de permissões completa
    5  prompt 5 (desafio): cargo ESTOQUISTA
"""
import argparse, base64, hashlib, hmac, json, os, socket, subprocess, sys, time
import urllib.error, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
# 50 bytes de propósito: se o JwtService deixar o jjwt escolher o algoritmo pelo tamanho
# da chave, o token sai HS384 e a checagem de "alg" acusa.
SEGREDO = 'segredo-do-validador-do-cap14-com-cinquenta-bytes!'
CAIO = {'nome': 'Caio', 'email': 'caio@gestorpro.com', 'senha': 'caio123'}
ANA = {'nome': 'Ana', 'email': 'ana@gestorpro.com', 'senha': 'ana12345', 'role': 'ADMIN'}
MARINA = {'email': 'marina@gestorpro.com', 'senha': 'marina123'}

falhas, total = [], 0


def confere(nome, condicao, detalhe=''):
    global total
    total += 1
    if condicao:
        print(f'  ✓ {nome}')
    else:
        print(f'  ✗ {nome}   {detalhe}')
        falhas.append(nome)


def porta_livre():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


def b64(dados):
    return base64.urlsafe_b64encode(dados).rstrip(b'=').decode()


def desb64(texto):
    return base64.urlsafe_b64decode(texto + '=' * (-len(texto) % 4))


def forjar(payload, segredo=SEGREDO, alg='HS256'):
    cabecalho = b64(json.dumps({'alg': alg, 'typ': 'JWT'}).encode())
    corpo = b64(json.dumps(payload).encode())
    if alg == 'none':
        return f'{cabecalho}.{corpo}.'
    selo = hmac.new(segredo.encode(), f'{cabecalho}.{corpo}'.encode(), hashlib.sha256).digest()
    return f'{cabecalho}.{corpo}.{b64(selo)}'


class Api:
    def __init__(self, porta):
        self.base = f'http://127.0.0.1:{porta}'

    def chamar(self, metodo, caminho, corpo=None, token=None, authorization=None):
        dados = json.dumps(corpo).encode() if corpo is not None else None
        req = urllib.request.Request(self.base + caminho, data=dados, method=metodo)
        if dados is not None:
            req.add_header('Content-Type', 'application/json')
        if token:
            req.add_header('Authorization', f'Bearer {token}')
        if authorization:
            req.add_header('Authorization', authorization)
        try:
            with urllib.request.urlopen(req, timeout=15) as r:
                status, texto = r.status, r.read().decode()
        except urllib.error.HTTPError as e:
            status, texto = e.code, e.read().decode()
        try:
            dado = json.loads(texto) if texto else None
        except ValueError:
            dado = None
        return status, texto, dado


def etapa0(api, log):
    print('\nEtapa 0 · só a dependência')
    for caminho in ('/produtos', '/clientes', '/fornecedores'):
        s, _, _ = api.chamar('GET', caminho)
        confere(f'GET {caminho} sem configurar nada → 401', s == 401, f'veio {s}')
    confere('log mostra a senha gerada pelo Spring Security',
            'Using generated security password' in log.read_text(errors='replace'))


def etapa1(api, etapa, sql):
    print('\nEtapa 1 · registro com senha em hash')
    s, texto, d = api.chamar('POST', '/auth/registrar', CAIO)
    confere('registrar Caio → 201', s == 201, f'veio {s}: {texto[:200]}')
    confere('resposta tem só id, nome, email e role',
            isinstance(d, dict) and set(d) == {'id', 'nome', 'email', 'role'}, texto[:200])
    confere('Caio nasce VENDEDOR', isinstance(d, dict) and d.get('role') == 'VENDEDOR', texto[:200])
    confere('resposta do registro não traz senha', 'senha' not in texto.lower() and '$2' not in texto, texto[:200])

    s, texto, d = api.chamar('POST', '/auth/registrar', ANA)
    confere('registrar com "role":"ADMIN" no corpo → 201 e VENDEDOR',
            s == 201 and isinstance(d, dict) and d.get('role') == 'VENDEDOR', f'veio {s}: {texto[:200]}')

    s, texto, _ = api.chamar('POST', '/auth/registrar', CAIO)
    confere('e-mail repetido → 409', s == 409, f'veio {s}: {texto[:200]}')
    confere('409 traz "E-mail já cadastrado"', 'E-mail já cadastrado' in texto, texto[:200])

    s, texto, d = api.chamar('POST', '/auth/registrar', {'nome': '', 'email': 'nao-e-email', 'senha': '123'})
    confere('registro inválido → 400', s == 400, f'veio {s}: {texto[:200]}')
    confere('400 aponta nome, email e senha',
            isinstance(d, dict) and {'nome', 'email', 'senha'} <= set(d), texto[:200])

    if sql:
        linhas = sql("select email || '|' || senha || '|' || role from usuarios order by id")
        senhas = {l.split('|')[0]: l.split('|')[1] for l in linhas.splitlines() if '|' in l}
        confere('senha do Caio gravada como hash BCrypt',
                senhas.get(CAIO['email'], '').startswith('$2') and CAIO['senha'] not in senhas.get(CAIO['email'], ''),
                str(senhas)[:200])
        confere('role gravada como texto', '|VENDEDOR' in linhas, linhas[:200])

    if etapa in (1, 2):
        s, _, _ = api.chamar('GET', '/produtos')
        confere('GET /produtos sem token voltou a responder 200', s == 200, f'veio {s}')


def etapa2(api):
    print('\nEtapa 2 · login devolve o crachá')
    s, texto, d = api.chamar('POST', '/auth/login', {'email': CAIO['email'], 'senha': CAIO['senha']})
    confere('login do Caio → 200', s == 200, f'veio {s}: {texto[:200]}')
    token = d.get('token') if isinstance(d, dict) else None
    confere('resposta do login tem só o token', isinstance(d, dict) and set(d) == {'token'}, texto[:200])
    partes = token.split('.') if token else []
    confere('token tem três partes', len(partes) == 3, str(token)[:80])
    if len(partes) == 3:
        cab, pay = json.loads(desb64(partes[0])), json.loads(desb64(partes[1]))
        confere('cabeçalho diz HS256', cab.get('alg') == 'HS256', str(cab))
        confere('payload: sub é o e-mail', pay.get('sub') == CAIO['email'], str(pay))
        confere('payload: role VENDEDOR', pay.get('role') == 'VENDEDOR', str(pay))
        confere('payload: iat e exp, com exp depois de iat',
                isinstance(pay.get('iat'), int) and isinstance(pay.get('exp'), int) and pay['exp'] > pay['iat'], str(pay))
        confere('payload não carrega senha', not any('senha' in k.lower() or 'password' in k.lower() for k in pay)
                and '$2' not in json.dumps(pay), str(pay))
        confere('assinatura confere com o segredo em UTF-8 e HS256',
                partes[2] == hmac_do(partes), 'o segredo foi tratado como Base64 ou o algoritmo não é HS256')

    s1, t1, d1 = api.chamar('POST', '/auth/login', {'email': CAIO['email'], 'senha': 'errada123'})
    s2, t2, d2 = api.chamar('POST', '/auth/login', {'email': 'ninguem@gestorpro.com', 'senha': 'caio123'})
    confere('senha errada → 401', s1 == 401, f'veio {s1}: {t1[:200]}')
    confere('e-mail inexistente → 401', s2 == 401, f'veio {s2}: {t2[:200]}')
    m1 = d1.get('message') or d1.get('mensagem') if isinstance(d1, dict) else None
    m2 = d2.get('message') or d2.get('mensagem') if isinstance(d2, dict) else None
    confere('as duas recusas têm a mesma mensagem', m1 is not None and m1 == m2, f'{m1!r} × {m2!r}')
    confere('mensagem é "E-mail ou senha inválidos"', m1 == 'E-mail ou senha inválidos', repr(m1))
    return token


def hmac_do(partes):
    """Recalcula o selo do token real com o segredo do validador."""
    return b64(hmac.new(SEGREDO.encode(), f'{partes[0]}.{partes[1]}'.encode(), hashlib.sha256).digest())


def corpo_de_erro(nome, texto, dado, status):
    confere(f'{nome}: corpo JSON com status, erro e mensagem',
            isinstance(dado, dict) and dado.get('status') == status and 'erro' in dado and 'mensagem' in dado, texto[:200])


def login(api, pessoa):
    s, texto, d = api.chamar('POST', '/auth/login', {'email': pessoa['email'], 'senha': pessoa['senha']})
    if s != 200 or not isinstance(d, dict) or 'token' not in d:
        confere(f'login de {pessoa["email"]}', False, f'veio {s}: {texto[:200]}')
        return None
    return d['token']


def etapa3(api, etapa, token_caio):
    print('\nEtapa 3 · a API exige o crachá')
    for caminho in ('/produtos', '/clientes', '/fornecedores', '/auth/eu'):
        s, texto, d = api.chamar('GET', caminho)
        confere(f'GET {caminho} sem token → 401', s == 401, f'veio {s}')
        if caminho == '/produtos':
            corpo_de_erro('401', texto, d, 401)
    for caminho in ('/produtos', '/clientes', '/fornecedores'):
        s, _, _ = api.chamar('GET', caminho, token=token_caio)
        confere(f'GET {caminho} com o token do Caio → 200', s == 200, f'veio {s}')

    c, p, a = token_caio.split('.')
    troca = lambda t: t[:5] + ('A' if t[5] != 'A' else 'B') + t[6:]
    agora = int(time.time())
    suspeitos = {
        'payload com um caractere trocado': f'{c}.{troca(p)}.{a}',
        'assinatura com um caractere trocado': f'{c}.{p}.{troca(a)}',
        'payload trocado para ADMIN, selo antigo':
            f'{c}.{b64(json.dumps({**json.loads(desb64(p)), "role": "ADMIN"}).encode())}.{a}',
        'token vencido (selo correto)': forjar({'sub': CAIO['email'], 'role': 'VENDEDOR', 'iat': agora - 7200, 'exp': agora - 3600}),
        'token ADMIN assinado com outro segredo':
            forjar({'sub': MARINA['email'], 'role': 'ADMIN', 'iat': agora, 'exp': agora + 3600}, segredo='outro-segredo-qualquer-com-mais-de-32-bytes'),
        'token "alg":"none"': forjar({'sub': MARINA['email'], 'role': 'ADMIN', 'iat': agora, 'exp': agora + 3600}, alg='none'),
        'lixo no lugar do token': 'isto.nao.e-um-token',
    }
    for nome, falso in suspeitos.items():
        s, _, _ = api.chamar('GET', '/produtos', token=falso)
        confere(f'{nome} → 401', s == 401, f'veio {s}')
    s, _, _ = api.chamar('GET', '/produtos', authorization=token_caio)
    confere('token sem a palavra Bearer → 401', s == 401, f'veio {s}')
    s, _, _ = api.chamar('GET', '/produtos',
                         token=forjar({'sub': CAIO['email'], 'role': 'VENDEDOR', 'iat': agora, 'exp': agora + 600}))
    confere('token HS256 feito fora da API com o mesmo segredo → 200', s == 200, f'veio {s}')

    s, texto, d = api.chamar('GET', '/auth/eu', token=token_caio)
    confere('GET /auth/eu com o token do Caio → 200 com os dados dele',
            s == 200 and isinstance(d, dict) and d.get('email') == CAIO['email'] and d.get('role') == 'VENDEDOR', f'veio {s}: {texto[:200]}')
    confere('/auth/eu não traz senha', 'senha' not in texto.lower() and '$2' not in texto, texto[:200])

    s, texto, _ = api.chamar('POST', '/auth/registrar', {'nome': 'Bia', 'email': 'bia@gestorpro.com', 'senha': 'bia12345'})
    confere('registro continua aberto → 201', s == 201, f'veio {s}: {texto[:200]}')
    s, _, _ = api.chamar('POST', '/auth/login', {'email': 'bia@gestorpro.com', 'senha': 'bia12345'})
    confere('login continua aberto → 200', s == 200, f'veio {s}')
    s, texto, _ = api.chamar('POST', '/auth/login', {'email': CAIO['email'], 'senha': 'errada123'})
    confere('login errado continua 401 com a mensagem', s == 401 and 'E-mail ou senha inválidos' in texto, f'veio {s}: {texto[:200]}')
    s, texto, _ = api.chamar('POST', '/auth/registrar', CAIO)
    confere('e-mail repetido continua 409 com a mensagem', s == 409 and 'E-mail já cadastrado' in texto, f'veio {s}: {texto[:200]}')

    if etapa == 3:
        regressao(api, token_caio)
        s, texto, d = api.chamar('POST', '/fornecedores', {'nome': 'TechDistrib', 'cnpj': '12.345.678/0001-90', 'categoria': 'Informática'}, token=token_caio)
        confere('sem regras por role: Caio cadastra fornecedor → 201', s == 201, f'veio {s}: {texto[:200]}')
        if s == 201:
            s, _, _ = api.chamar('DELETE', f'/fornecedores/{d["id"]}', token=token_caio)
            confere('sem regras por role: Caio exclui fornecedor → 204', s == 204, f'veio {s}')


def regressao(api, token):
    s, texto, _ = api.chamar('GET', '/produtos/999999', token=token)
    confere('regressão: GET /produtos/999999 com token → 404 com a mensagem',
            s == 404 and 'Produto não encontrado' in texto, f'veio {s}: {texto[:200]}')
    s, texto, d = api.chamar('POST', '/produtos', {'nome': '', 'preco': -5}, token=token)
    confere('regressão: POST /produtos inválido com token → 400 com os campos',
            s == 400 and isinstance(d, dict) and {'nome', 'preco'} <= set(d), f'veio {s}: {texto[:200]}')


def etapa4(api, token_caio):
    print('\nEtapa 4 · a matriz de permissões')
    token_marina = login(api, MARINA)
    confere('ADMIN inicial (Marina) existe e faz login', token_marina is not None)
    if not token_marina:
        return
    pay = json.loads(desb64(token_marina.split('.')[1]))
    confere('token da Marina traz role ADMIN', pay.get('role') == 'ADMIN', str(pay))
    quem = {'sem token': None, 'VENDEDOR': token_caio, 'ADMIN': token_marina}

    def linha(metodo, caminho, esperado, corpo=None):
        """esperado = (sem token, VENDEDOR, ADMIN). Devolve o JSON da última chamada."""
        ultimo = None
        for (nome, token), status in zip(quem.items(), esperado):
            s, texto, ultimo = api.chamar(metodo, caminho, corpo, token=token)
            confere(f'{metodo} {caminho} · {nome} → {status}', s == status, f'veio {s}: {texto[:160]}')
            if s == 403 and metodo == 'DELETE' and caminho.startswith('/produtos'):
                corpo_de_erro('403', texto, ultimo, 403)
        return ultimo

    forn = {'nome': 'TechDistrib', 'cnpj': '12.345.678/0001-90', 'categoria': 'Informática'}
    f = linha('POST', '/fornecedores', (401, 403, 201), forn) or {}
    fid = f.get('id')
    prod = {'nome': 'Teclado Mecânico', 'preco': 320.00, 'estoque': 12, 'categoria': 'Periféricos', 'fornecedorId': fid}
    p = linha('POST', '/produtos', (401, 403, 201), prod) or {}
    pid = p.get('id')
    cli = {'nome': 'Padaria Pão Quente', 'email': 'contato@paoquente.com'}
    c = linha('POST', '/clientes', (401, 201, 201), cli) or {}
    cid = c.get('id')

    for recurso, rid in (('fornecedores', fid), ('produtos', pid), ('clientes', cid)):
        linha('GET', f'/{recurso}', (401, 200, 200))
        linha('GET', f'/{recurso}/{rid}', (401, 200, 200))
    linha('PUT', f'/clientes/{cid}', (401, 200, 200), cli)
    linha('PUT', f'/produtos/{pid}', (401, 403, 200), prod)
    linha('PUT', f'/fornecedores/{fid}', (401, 403, 200), forn)
    linha('GET', '/auth/eu', (401, 200, 200))

    regressao(api, token_marina)
    s, texto, _ = api.chamar('GET', '/clientes/999999', token=token_caio)
    confere('regressão: 404 também para o VENDEDOR', s == 404 and 'Cliente não encontrado' in texto, f'veio {s}: {texto[:160]}')

    usuarios = linha('GET', '/usuarios', (401, 403, 200))
    s, texto, _ = api.chamar('GET', '/usuarios', token=token_marina)
    confere('GET /usuarios não traz senha em nenhum item', 'senha' not in texto.lower() and '$2' not in texto, texto[:200])
    emails = [u.get('email') for u in usuarios] if isinstance(usuarios, list) else []
    confere('lista tem Caio, Ana e uma única Marina',
            CAIO['email'] in emails and ANA['email'] in emails and emails.count(MARINA['email']) == 1, str(emails))
    ana_id = next((u['id'] for u in usuarios if u.get('email') == ANA['email']), None) if isinstance(usuarios, list) else None

    token_ana_antigo = login(api, ANA)
    d = linha('PUT', f'/usuarios/{ana_id}/role', (401, 403, 200), {'role': 'ADMIN'})
    confere('PUT role devolve a Ana como ADMIN, sem senha',
            isinstance(d, dict) and d.get('role') == 'ADMIN' and 'senha' not in d, str(d)[:200])
    s, _, _ = api.chamar('GET', '/usuarios', token=token_ana_antigo)
    confere('crachá antigo da Ana ainda diz VENDEDOR → 403', s == 403, f'veio {s}')
    s, _, _ = api.chamar('GET', '/usuarios', token=login(api, ANA))
    confere('depois de novo login, a Ana é ADMIN → 200', s == 200, f'veio {s}')

    marina_id = next((u['id'] for u in usuarios if u.get('email') == MARINA['email']), None) if isinstance(usuarios, list) else None
    s, texto, d = api.chamar('PUT', f'/usuarios/{ana_id}/role', {'role': 'VENDEDOR'}, token=token_marina)
    confere('com dois ADMINs, rebaixar a Ana → 200', s == 200 and isinstance(d, dict) and d.get('role') == 'VENDEDOR', f'veio {s}: {texto[:160]}')
    s, texto, _ = api.chamar('PUT', f'/usuarios/{marina_id}/role', {'role': 'VENDEDOR'}, token=token_marina)
    confere('rebaixar a única ADMIN → 409 com a mensagem',
            s == 409 and 'O sistema precisa de pelo menos um ADMIN' in texto, f'veio {s}: {texto[:160]}')
    s, texto, d = api.chamar('PUT', f'/usuarios/{marina_id}/role', {'role': 'ADMIN'}, token=token_marina)
    confere('manter a única ADMIN como ADMIN → 200', s == 200 and isinstance(d, dict) and d.get('role') == 'ADMIN', f'veio {s}: {texto[:160]}')
    s, _, d = api.chamar('GET', '/usuarios', token=token_marina)
    confere('a Marina continua ADMIN no banco',
            isinstance(d, list) and any(u.get('email') == MARINA['email'] and u.get('role') == 'ADMIN' for u in d), str(d)[:200])

    s, texto, _ = api.chamar('PUT', f'/usuarios/{ana_id}/role', {'role': 'CHEFE'}, token=token_marina)
    confere('role que não existe → 400', s == 400, f'veio {s}: {texto[:160]}')
    s, texto, _ = api.chamar('PUT', f'/usuarios/{ana_id}/role', {}, token=token_marina)
    confere('role ausente → 400', s == 400, f'veio {s}: {texto[:160]}')
    s, texto, _ = api.chamar('PUT', '/usuarios/999999/role', {'role': 'ADMIN'}, token=token_marina)
    confere('usuário inexistente → 404 com a mensagem', s == 404 and 'Usuário não encontrado' in texto, f'veio {s}: {texto[:160]}')

    s, texto, d = api.chamar('POST', '/auth/registrar', {'nome': 'Zé', 'email': 'ze@gestorpro.com', 'senha': 'ze123456', 'role': 'ADMIN'})
    confere('registro com "role":"ADMIN" continua criando VENDEDOR',
            s == 201 and isinstance(d, dict) and d.get('role') == 'VENDEDOR', f'veio {s}: {texto[:160]}')

    agora = int(time.time())
    falso = forjar({'sub': MARINA['email'], 'role': 'ADMIN', 'iat': agora, 'exp': agora + 3600}, segredo='outro-segredo-qualquer-com-mais-de-32-bytes')
    s, _, _ = api.chamar('DELETE', f'/produtos/{pid}', token=falso)
    confere('DELETE com crachá de ADMIN falsificado → 401', s == 401, f'veio {s}')

    print('  — a requisição-ataque do capítulo —')
    linha('DELETE', f'/produtos/{pid}', (401, 403, 204))
    linha('DELETE', f'/clientes/{cid}', (401, 403, 204))
    linha('DELETE', f'/fornecedores/{fid}', (401, 403, 204))


def etapa5(api):
    print('\nEtapa 5 · o cargo novo (ESTOQUISTA)')
    token_marina = login(api, MARINA)
    edu = {'nome': 'Edu', 'email': 'edu@gestorpro.com', 'senha': 'edu12345'}
    s, texto, d = api.chamar('POST', '/auth/registrar', edu)
    confere('registrar o Edu → 201 como VENDEDOR', s == 201 and isinstance(d, dict) and d.get('role') == 'VENDEDOR', f'veio {s}: {texto[:160]}')
    edu_id = d.get('id') if isinstance(d, dict) else None
    s, texto, d = api.chamar('PUT', f'/usuarios/{edu_id}/role', {'role': 'ESTOQUISTA'}, token=token_marina)
    confere('Marina transforma o Edu em ESTOQUISTA → 200', s == 200 and isinstance(d, dict) and d.get('role') == 'ESTOQUISTA', f'veio {s}: {texto[:200]}')
    token_edu = login(api, edu)
    if not token_edu:
        return
    pay = json.loads(desb64(token_edu.split('.')[1]))
    confere('token do Edu traz role ESTOQUISTA', pay.get('role') == 'ESTOQUISTA', str(pay))

    forn = {'nome': 'TechDistrib', 'cnpj': '12.345.678/0001-90', 'categoria': 'Informática'}
    _, _, f = api.chamar('POST', '/fornecedores', forn, token=token_marina)
    fid = (f or {}).get('id')
    cli = {'nome': 'Padaria Pão Quente', 'email': 'contato@paoquente.com'}
    _, _, c = api.chamar('POST', '/clientes', cli, token=token_marina)
    cid = (c or {}).get('id')
    prod = {'nome': 'Teclado Mecânico', 'preco': 320.00, 'estoque': 12, 'categoria': 'Periféricos', 'fornecedorId': fid}

    def linha(metodo, caminho, status, corpo=None):
        s, texto, d = api.chamar(metodo, caminho, corpo, token=token_edu)
        confere(f'{metodo} {caminho} · ESTOQUISTA → {status}', s == status, f'veio {s}: {texto[:160]}')
        return d

    p = linha('POST', '/produtos', 201, prod) or {}
    pid = p.get('id')
    for caminho in ('/fornecedores', f'/fornecedores/{fid}', '/produtos', f'/produtos/{pid}', '/clientes', f'/clientes/{cid}', '/auth/eu'):
        linha('GET', caminho, 200)
    linha('PUT', f'/produtos/{pid}', 200, prod)
    linha('POST', '/clientes', 403, cli)
    linha('PUT', f'/clientes/{cid}', 403, cli)
    linha('POST', '/fornecedores', 403, forn)
    linha('PUT', f'/fornecedores/{fid}', 403, forn)
    for caminho in (f'/produtos/{pid}', f'/clientes/{cid}', f'/fornecedores/{fid}'):
        linha('DELETE', caminho, 403)
    linha('GET', '/usuarios', 403)
    linha('PUT', f'/usuarios/{edu_id}/role', 403, {'role': 'ADMIN'})
    s, _, _ = api.chamar('POST', '/produtos', prod, token=login(api, CAIO))
    confere('VENDEDOR continua sem cadastrar produto → 403', s == 403, f'veio {s}')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--projeto', default=str(RAIZ / 'tooling/cap14/api-referencia'))
    ap.add_argument('--etapa', type=int, default=4, choices=range(6))
    ap.add_argument('--manter-log', action='store_true', help='não apaga o log da aplicação')
    args = ap.parse_args()
    projeto = Path(args.projeto).resolve()
    props = (projeto / 'src/main/resources/application.properties').read_text()
    senha_db = next(l.split('=', 1)[1] for l in props.splitlines() if l.startswith('spring.datasource.password='))

    print(f'Projeto: {projeto}\nEtapa esperada: {args.etapa}')
    r = subprocess.run(['./mvnw', '-q', '-DskipTests', 'package'], cwd=projeto, text=True,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if r.returncode != 0:
        print('✗ o projeto não compila:\n' + r.stdout[-3000:])
        return 1
    jar = next(projeto.glob('target/*-SNAPSHOT.jar'))

    porta_db, porta_api = porta_livre(), porta_livre()
    banco = f'cap14-validador-{porta_db}'
    log = projeto / 'target/validador-cap14.log'
    proc = None

    def docker(*a):
        return subprocess.run(['docker', *a], text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)

    def sql(consulta):
        return docker('exec', banco, 'psql', '-U', 'gestorpro', '-d', 'gestorpro', '-At', '-c', consulta).stdout

    try:
        r = docker('run', '-d', '--name', banco, '-e', 'POSTGRES_DB=gestorpro', '-e', 'POSTGRES_USER=gestorpro',
                   '-e', f'POSTGRES_PASSWORD={senha_db}', '-p', f'127.0.0.1:{porta_db}:5432', 'postgres:17')
        if r.returncode != 0:
            print('✗ não consegui subir o PostgreSQL no Docker:\n' + r.stdout)
            return 1
        for _ in range(60):
            if docker('exec', banco, 'pg_isready', '-U', 'gestorpro', '-d', 'gestorpro').returncode == 0:
                break
            time.sleep(1)
        time.sleep(1)

        env = {**os.environ, 'SPRING_DATASOURCE_URL': f'jdbc:postgresql://localhost:{porta_db}/gestorpro',
               'SERVER_PORT': str(porta_api), 'JWT_SECRET': SEGREDO, 'SPRING_JPA_SHOW_SQL': 'false'}
        with open(log, 'w') as saida:
            proc = subprocess.Popen(['java', '-jar', str(jar)], env=env, stdout=saida, stderr=saida)
        api = Api(porta_api)
        for _ in range(90):
            if proc.poll() is not None:
                print('✗ a aplicação não subiu. Fim do log:\n' + log.read_text(errors='replace')[-3000:])
                return 1
            try:
                api.chamar('GET', '/produtos')
                break
            except (urllib.error.URLError, ConnectionError, OSError):
                time.sleep(1)
        else:
            print('✗ a aplicação não respondeu em 90 s')
            return 1

        if args.etapa == 0:
            etapa0(api, log)
        else:
            etapa1(api, args.etapa, sql)
            token_caio = etapa2(api) if args.etapa >= 2 else None
            if args.etapa >= 3 and token_caio:
                etapa3(api, args.etapa, token_caio)
            if args.etapa >= 4 and token_caio:
                etapa4(api, token_caio)
            if args.etapa >= 5 and token_caio:
                etapa5(api)
    finally:
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=15)
            except subprocess.TimeoutExpired:
                proc.kill()
        docker('rm', '-f', banco)
        if not args.manter_log and not falhas and log.exists():
            log.unlink()

    print(f'\n{total - len(falhas)} de {total} conferências passaram.')
    if falhas:
        print('Falharam:')
        for f in falhas:
            print(f'  - {f}')
        return 1
    print('Matriz cumprida.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
