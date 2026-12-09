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
  'Download résumé': 'Baixar currículo',
  'Which format?': 'Em qual formato?',
  Cancel: 'Cancelar',
  'Digital designer': 'Designer digital',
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
