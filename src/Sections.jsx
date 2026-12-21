import { Suspense } from 'react'
import { ComingSoon, MediaPanel, Strip, WhitePage } from './Pages.jsx'
import DesignList from './DesignList.jsx'
import SectionIcon from './SectionIcon.jsx'
import { useLanguage } from './language.jsx'

// Seções internas (fora da home e dos cases). Um chunk só, carregado na primeira visita.
export default function Sections({ section, route, white, project, designView, media, item, light, portrait, compact, radioSeen, leave, select, openProject, LogPage, DesignView, RadioPage }) {
  const { t } = useLanguage()
  const sectionOpen = !!section || designView
  const list = compact && (designView || media?.id === 'design') // celular: os projetos em lista, um toque abre o case
  const plain = media || section?.type === 'radio' || section?.type === 'soon'
  return (
    <>
      <SectionIcon id={plain ? null : section?.id} open={sectionOpen && !media} light={light} />
      {section?.type === 'log' && <Suspense fallback={null}>
        <LogPage key={section.id} id={section.id} label={t(section.label)} portrait={portrait} />
      </Suspense>}
      {list && <DesignList onOpen={openProject} />}
      {designView && !list && <Suspense fallback={null}><DesignView onOpen={openProject} light={light} /></Suspense>}
      <ComingSoon open={section?.type === 'soon'} />
      {radioSeen && <Suspense fallback={null}><RadioPage open={section?.type === 'radio'} light={light} portrait={portrait} /></Suspense>}
      <MediaPanel section={list ? null : media} item={item} onSelect={select} onOpen={openProject} light={light} paused={!!project} />
      <Strip route={route} item={item} onSelect={(it) => (it.project && it.id === item?.id ? openProject(it) : select(it))} hidden={!sectionOpen || list || (portrait && section?.type === 'log')} light={light} />
      <WhitePage route={white ? route : ''} onBack={() => leave('')} />
    </>
  )
}
