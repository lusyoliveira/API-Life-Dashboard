import crypto from 'node:crypto';

export const TAMANHO_MAX_FOTO_BYTES = 2 * 1024 * 1024; // 2 MB
export const LIMITE_ONLINE_MS = 2 * 60 * 1000; // 2 min
export const LIMITE_AUSENTE_MS = 10 * 60 * 1000; // 10 min

const scryptAsync = (senha, salt, keylen, options) =>
  new Promise((resolve, reject) => {
    crypto.scrypt(senha, salt, keylen, options, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey);
    });
  });

/**
 * Gera hash de senha com scrypt e salt aleatório exclusivo (sem dependência nativa).
 * Formato salvo: scrypt$N$r$p$saltHex$hashHex
 */
export async function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  const N = 16384;
  const r = 8;
  const p = 1;
  const derived = await scryptAsync(String(senha), salt, 64, { N, r, p });
  return `scrypt$${N}$${r}$${p}$${salt}$${derived.toString('hex')}`;
}

export async function verificarSenha(senha, hashArmazenado) {
  if (!senha || !hashArmazenado || typeof hashArmazenado !== 'string') return false;
  const partes = hashArmazenado.split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const N = Number(partes[1]);
  const r = Number(partes[2]);
  const p = Number(partes[3]);
  const salt = partes[4];
  const hashHex = partes[5];
  if (!salt || !hashHex || !Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }
  try {
    const esperado = Buffer.from(hashHex, 'hex');
    const calculado = await scryptAsync(String(senha), salt, esperado.length, { N, r, p });
    if (calculado.length !== esperado.length) return false;
    return crypto.timingSafeEqual(calculado, esperado);
  } catch {
    return false;
  }
}

export function hashSHA256(valor) {
  return crypto.createHash('sha256').update(String(valor)).digest('hex');
}

export function compararHashSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function gerarTokenSessao() {
  return crypto.randomBytes(32).toString('hex');
}

export function gerarCodigoRecuperacao() {
  return crypto.randomInt(100000, 1000000).toString();
}

export function validarEmail(email) {
  const limpo = String(email || '').trim().toLowerCase();
  if (!limpo || limpo.length > 180) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpo) ? limpo : '';
}

export function validarUsername(username) {
  const limpo = String(username || '').trim().toLowerCase().replace(/^@+/, '');
  return /^[a-z0-9._-]{3,32}$/.test(limpo) ? limpo : '';
}

export function avaliarForcaSenha(senha) {
  const texto = String(senha || '');
  const erros = [];
  if (texto.length < 8) erros.push('Mínimo de 8 caracteres');
  if (texto.length > 128) erros.push('Máximo de 128 caracteres');
  if (!/[a-z]/.test(texto)) erros.push('Ao menos 1 letra minúscula');
  if (!/[A-Z]/.test(texto)) erros.push('Ao menos 1 letra maiúscula');
  if (!/\d/.test(texto)) erros.push('Ao menos 1 número');
  return { valida: erros.length === 0, erros };
}

function detectarMimePorMagicBytes(buf) {
  if (!buf || buf.length < 12) return '';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return 'image/gif';
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return '';
}

export function sanitizarFotoPerfil(valor) {
  if (valor === null || valor === undefined || valor === '') return { ok: true, valor: '' };
  if (typeof valor !== 'string') return { ok: false, erro: 'Formato de imagem inválido.' };
  const limpo = valor.trim();
  if (!limpo) return { ok: true, valor: '' };

  const match = limpo.match(/^data:(image\/(png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/);
  if (match) {
    const mimeDeclarado = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
    const buffer = Buffer.from(match[3].replace(/\s+/g, ''), 'base64');
    if (!buffer.length || buffer.length > TAMANHO_MAX_FOTO_BYTES) {
      return { ok: false, erro: 'A foto de perfil deve ter no máximo 2 MB.' };
    }
    const mimeReal = detectarMimePorMagicBytes(buffer);
    if (!mimeReal || mimeReal !== mimeDeclarado) {
      return { ok: false, erro: 'Imagem inválida ou corrompida. Use PNG, JPG, WEBP ou GIF.' };
    }
    return { ok: true, valor: `data:${mimeReal};base64,${buffer.toString('base64')}` };
  }

  try {
    const parsed = new URL(limpo);
    if (parsed.protocol === 'https:') {
      return { ok: true, valor: parsed.href };
    }
  } catch {
    // ignora
  }
  return { ok: false, erro: 'Use PNG, JPG, WEBP ou GIF (até 2 MB) ou URL HTTPS.' };
}

export function descreverDispositivo(ua = '') {
  const texto = String(ua || '');
  let navegador = 'Navegador';
  if (/Edg\//i.test(texto)) navegador = 'Edge';
  else if (/OPR\//i.test(texto) || /Opera/i.test(texto)) navegador = 'Opera';
  else if (/Chrome\//i.test(texto)) navegador = 'Chrome';
  else if (/Firefox\//i.test(texto)) navegador = 'Firefox';
  else if (/Safari\//i.test(texto) && !/Chrome/i.test(texto)) navegador = 'Safari';

  let so = 'Dispositivo desconhecido';
  if (/Windows/i.test(texto)) so = 'Windows';
  else if (/Android/i.test(texto)) so = 'Android';
  else if (/iPhone|iPad|iPod/i.test(texto)) so = 'iOS';
  else if (/Mac OS X|Macintosh/i.test(texto)) so = 'macOS';
  else if (/Linux/i.test(texto)) so = 'Linux';

  return `${navegador} em ${so}`;
}

export function calcularEstadoPresenca(usuario) {
  if (!usuario || !usuario.online) return 'offline';
  const ultimoMs = usuario.ultimoAcesso ? new Date(usuario.ultimoAcesso).getTime() : 0;
  if (!ultimoMs || Number.isNaN(ultimoMs)) return 'offline';
  const decorrido = Date.now() - ultimoMs;
  if (decorrido > LIMITE_AUSENTE_MS) return 'offline';
  if (usuario.estadoPresenca === 'ausente' || decorrido > LIMITE_ONLINE_MS) return 'ausente';
  return 'online';
}

export function serializarUsuario(usuario, { incluirEmail = false, incluirSeguranca = false } = {}) {
  if (!usuario) return null;
  const plain = typeof usuario.toJSON === 'function' ? usuario.toJSON() : usuario;
  const statusOnline = calcularEstadoPresenca(plain);
  const identificadorLogin = plain.login ?? plain.username ?? '';
  const saida = {
    id: plain.id,
    login: identificadorLogin,
    username: identificadorLogin,
    nome: plain.nome,
    bio: plain.bio || '',
    fotoPerfil: plain.fotoPerfil || '',
    online: statusOnline === 'online',
    statusOnline,
    ultimoAcesso: plain.ultimoAcesso || null,
    dataCriacao: plain.cadastro || plain.dataCriacao || null,
    dataAtualizacao: plain.alteracao || plain.dataAtualizacao || null
  };
  if (incluirEmail) {
    saida.email = plain.email;
    saida.role = plain.role || 'user';
    saida.emailVerificado = Boolean(plain.emailVerificado);
  }
  if (incluirSeguranca) {
    saida.ultimoLogin = plain.ultimoLogin || null;
    saida.senhaAlteradaEm = plain.senhaAlteradaEm || null;
    saida.tentativasFalhas = Number(plain.tentativasFalhas) || 0;
    saida.bloqueadoAte = plain.bloqueadoAte || null;
  }
  return saida;
}

export function obterIp(req) {
  return String(req.ip || req.socket?.remoteAddress || 'desconhecido').slice(0, 64);
}