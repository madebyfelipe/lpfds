// Vídeos do canal do Felipe (playlist PORTFÓLIO). Nome e tipo saem do título no YouTube ou do que aparece assinado no próprio vídeo.
// [id, nome, tipo, duração, formato]
const ANUNCIO = { pt: 'Anúncio', en: 'Ad' }, REELS = { pt: 'Reels', en: 'Reels' }, OUTRO = (pt, en) => ({ pt, en, outro: true })
const V = 0.5625, H = 1.7778
export const PLAYLIST = 'https://www.youtube.com/playlist?list=PLLA3eJbxFVBzlHbNXiV1h2WR0u9f9F1K7'
export const VIDEOS = [
  ['icL8stnrm_E', 'Veladerm', ANUNCIO, '0:46', V],
  ['jVapSKo16Xs', 'Bar & Bar', ANUNCIO, '0:31', V],
  ['BKuwg8UVlYM', 'iVoei, Dubai', REELS, '0:45', V],
  ['Oh-c3jmC2zg', 'Veladerm, guia', ANUNCIO, '0:48', V],
  ['oJabZXp6ZiM', 'Anúncio 14', ANUNCIO, '0:50', V],
  ['YschL3JsQWs', 'iVoei, praias', REELS, '0:25', V],
  ['l87AEcTz4_k', 'Anúncio 13', ANUNCIO, '0:42', V],
  ['vhEMQGFo3d4', 'Anúncio 12', ANUNCIO, '0:28', V],
  ['fGovryNnezg', 'Anúncio 11', ANUNCIO, '0:41', V],
  ['2C7-Kv2U39c', 'Anúncio 10', ANUNCIO, '1:01', V],
  ['xCmq9JUbl2c', 'Anúncio 8', ANUNCIO, '0:28', V],
  ['tW9DOSfIXYI', 'Reels 15', REELS, '1:44', V],
  ['ymOkW5FVwUE', 'iVoei, litoral', REELS, '1:11', V],
  ['Yzn9SQHUGac', 'iVoei, cabine', REELS, '0:42', V],
  ['2dHtyiSzMsA', 'Reels 9', REELS, '0:53', V],
  ['ZWuZAlmrP14', 'iVoei', OUTRO('Institucional', 'Brand film'), '0:26', V],
  ['wn7rzd5Cvc4', 'iVoei, uniforme', OUTRO('Vídeo 3D', '3D video'), '0:13', 1],
  ['zL6jUAo3VZc', 'iVoei, aula 16', OUTRO('Treinamento', 'Training'), '2:57', H],
  ['sFoEUNtBZTA', 'iVoei, aula 1', OUTRO('Treinamento', 'Training'), '7:51', H],
].map(([id, nome, tipo, tempo, ar]) => ({ id, nome: { pt: nome, en: nome.replace('Anúncio', 'Ad').replace('guia', 'guide').replace('praias', 'beaches').replace('litoral', 'coast').replace('cabine', 'cabin').replace('uniforme', 'uniform').replace('aula', 'lesson') }, tipo, tempo, ar, grupo: tipo === ANUNCIO ? 0 : tipo === REELS ? 1 : 2 }))
export const assiste = (v) => `https://www.youtube.com/watch?v=${v.id}`
