import { createContext, useContext } from 'react'

const PT = {
  Main: 'Principal',
  Site: 'Site',
  Home: 'Início',
  Experience: 'Experiência',
  Coding: 'Programação',
  Albums: 'Álbuns',
  'Games & Culture': 'Jogos e cultura',
  'Energy Drinks': 'Energéticos',
  Favorites: 'Favoritos',
  About: 'Sobre',
  Contact: 'Contato',
  'Main menu': 'Menu principal',
  'Close menu': 'Fechar menu',
  'Light theme': 'Tema claro',
  Enter: 'Entrar',
  'Enter the site': 'Entrar no site',
  'Coming soon': 'Em breve',
  "Albums I've been listening to.": 'Álbuns que ando ouvindo.',
  'Ranking of the Monsters I tried.': 'Ranking dos Monsters que já provei.',
  'Among the worst': 'Entre os piores',
  'The worst': 'Os piores',
  'Open project': 'Abrir projeto',
  'Open {title}': 'Abrir {title}',
  '{title} details': 'Detalhes de {title}',
  'Browse items': 'Navegar pelos itens',
  'About Felipe': 'Sobre o Felipe',
  'Go back': 'Voltar',
  '{title} case study': 'Estudo de caso de {title}',
  '{index} of {total}': '{index} de {total}',
  'Open image {index} of {total}: {title}': 'Abrir imagem {index} de {total}: {title}',
  '{title} image gallery': 'Galeria de imagens de {title}',
  'Close gallery': 'Fechar galeria',
  'Previous image': 'Imagem anterior',
  'Next image': 'Próxima imagem',
  'Zoom in': 'Ampliar imagem',
  'Zoom out': 'Reduzir imagem',
  'Image unavailable': 'Imagem indisponível',
  Projects: 'Projetos',
  Gallery: 'Galeria',
  Statement: 'Frase do projeto',
  'Scope and execution': 'Escopo e execução',
  Scope: 'Escopo',
  Execution: 'Execução',
  'About the project': 'Sobre o projeto',
  'Behind the scenes of {title}': 'Bastidores do projeto {title}',
  'The live site': 'O site, ao vivo',
  Presentation: 'Apresentação',
  'The full project, as delivered to the client.': 'O projeto completo, como foi entregue ao cliente.',
  'Next project': 'Próximo projeto',
  'Next project: {title}': 'Próximo projeto: {title}',
  '{title} project cover': 'Capa do projeto {title}',
  '{title} site pages': 'Páginas do site {title}',
  '{title}, {page} page. Scroll to go through the whole screen.': '{title}, página {page}. Role para percorrer a tela inteira.',
  'Full screenshot of the {page} page of the {title} site': 'Captura completa da página {page} do site {title}',
  'Scroll to browse the site': 'Role para navegar pelo site',
  'Open the {page} page in the window above': 'Abrir a página {page} na janela acima',
  '{title} full presentation': 'Apresentação completa de {title}',
  '{title}, piece {n}': '{title}, peça {n}',
  'View the full presentation': 'Ver apresentação completa',
  'Collapse the presentation': 'Recolher apresentação',
  'Download résumé': 'Baixar currículo',
  'Which format?': 'Em qual formato?',
  Cancel: 'Cancelar',
  'Creative director': 'Diretor criativo',
  'Web solutions': 'Soluções web',
  'Art director': 'Diretor de arte',
  Creative: 'Criativo',
  'Radio player': 'Player da rádio',
  'Made by Felipe Radio': 'Rádio Made by Felipe',
  'Play radio': 'Tocar rádio',
  'Pause radio': 'Pausar rádio',
  Ready: 'Pronta',
  'Loading…': 'Carregando…',
  'Radio off air': 'Rádio fora do ar',
  Live: 'Ao vivo',
  'Tuning in…': 'Sintonizando…',
  '{n} listening now': '{n} ouvindo agora',
  Elapsed: 'Tempo decorrido',
  'On air now: {name}.': 'No ar agora: {name}.',
  'Listen live': 'Ouvir ao vivo',
  Radio: 'Rádio',
  'Off air': 'Fora do ar',
  '{n} listening': '{n} ouvindo',
  'Open the radio page: {title}': 'Abrir a aba Rádio: {title}',
  'Open the radio page': 'Abrir a aba Rádio',
  'Like this track ({n} likes)': 'Curtir esta faixa ({n} curtidas)',
  'Unlike this track ({n} likes)': 'Descurtir esta faixa ({n} curtidas)',
  Mute: 'Silenciar',
  Unmute: 'Ativar som',
  Volume: 'Volume',
  'Now playing': 'Tocando agora',
  'Nothing on air right now': 'Nada no ar agora',
  Pause: 'Pausar',
  'Try again': 'Tentar de novo',
  'Played a moment ago': 'Tocou agora há pouco',
  'The list fills up as tracks play.': 'A lista enche conforme as faixas tocam.',
  'Made by Felipe Radio, on air.': 'Rádio Made by Felipe, no ar.',
  'One live stream, the same for everyone: whoever tunes in hears the same track at the same moment. Like the track that is playing and leave a note on the wall.': 'Uma transmissão ao vivo, igual para todo mundo: quem sintoniza ouve a mesma faixa no mesmo instante. Curta a faixa que está tocando e deixe um recado no mural.',
  Wall: 'Mural',
  'The wall is closed for now.': 'O mural está fechado por enquanto.',
  'Name (optional)': 'Nome (opcional)',
  Message: 'Mensagem',
  '{n} of {max} characters': '{n} de {max} caracteres',
  Send: 'Enviar',
  'Sending…': 'Enviando…',
  'Sent. Thanks!': 'Enviado. Valeu!',
  'Could not load the wall.': 'Não foi possível carregar o mural.',
  'Loading the wall…': 'Carregando o mural…',
  'Be the first to comment.': 'Seja o primeiro a comentar.',
  Anonymous: 'Anônimo',
  'while {track} was playing': 'enquanto tocava {track}',
  'Load more': 'Carregar mais',
  'Could not load more comments.': 'Não foi possível carregar mais comentários.',
  'The wall is closed.': 'O mural está fechado.',
  'Too many messages. Wait a minute and try again.': 'Muitas mensagens. Espere um minuto e tente de novo.',
  'Too many likes. Try again later.': 'Muitas curtidas. Tente mais tarde.',
  'Write at least 2 characters.': 'Escreva pelo menos 2 caracteres.',
  'Track not found.': 'Faixa não encontrada.',
  'Could not like. Try again.': 'Não foi possível curtir. Tente de novo.',
  'Could not send. Check your connection and try again.': 'Não foi possível enviar. Confira a conexão e tente de novo.',
}

export const LanguageContext = createContext(null)
export const useLanguage = () => useContext(LanguageContext)

export function readLanguage() {
  const query = new URLSearchParams(location.search).get('lang')
  if (query === 'en' || query === 'pt') return query
  try { return localStorage.getItem('language') === 'pt' ? 'pt' : 'en' } catch { return 'en' }
}

export function translate(lang, key, values = {}) {
  const text = lang === 'pt' ? PT[key] ?? key : key
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '')
}

export function LanguageSwitch() {
  const { lang, changeLanguage } = useLanguage()
  return (
    <div className="language-switch" role="group" aria-label={lang === 'pt' ? 'Idioma do site' : 'Site language'}>
      {['en', 'pt'].map((code) => (
        <button key={code} type="button" lang={code === 'pt' ? 'pt-BR' : 'en'}
          aria-label={code === 'pt' ? 'Português do Brasil' : 'English'} aria-pressed={lang === code}
          onClick={() => changeLanguage(code)}>{code.toUpperCase()}</button>
      ))}
    </div>
  )
}
