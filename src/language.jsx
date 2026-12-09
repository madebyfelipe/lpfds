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
  Close: 'Fechar',
  'Close menu': 'Fechar menu',
  'Main menu': 'Menu principal',
  'Previous section': 'Seção anterior',
  'Next section': 'Próxima seção',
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
  Projects: 'Projetos',
  'Download résumé': 'Baixar currículo',
  'Which format?': 'Em qual formato?',
  Cancel: 'Cancelar',
  'Digital designer': 'Designer digital',
  'Art director': 'Diretor de arte',
  Creative: 'Criativo',
  'Radio player': 'Player da rádio',
  Power: 'Ligar ou desligar o visor',
  'Play radio': 'Tocar rádio',
  'Pause radio': 'Pausar rádio',
  'Previous album': 'Álbum anterior',
  'Next album': 'Próximo álbum',
  'Volume down': 'Diminuir volume',
  'Volume up': 'Aumentar volume',
  'Loading…': 'Carregando…',
  'Radio off air': 'Rádio fora do ar',
  Live: 'Ao vivo',
  Play: 'Tocar',
  Pause: 'Pausar',
  Prev: 'Ant.',
  Next: 'Próx.',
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
