import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Library, RefreshCw, Sparkles, X } from 'lucide-react'
import { shayaris } from './data/shayaris'

function randomIndex(pool, previousIndex = -1) {
  if (!pool.length) return -1
  if (pool.length === 1) return pool[0]
  let next
  do {
    next = pool[Math.floor(Math.random() * pool.length)]
  } while (next === previousIndex)
  return next
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * shayaris.length))
  const [openEnglish, setOpenEnglish] = useState(false)
  const [openGlossary, setOpenGlossary] = useState(false)
  const [activeWord, setActiveWord] = useState(null)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [activePoet, setActivePoet] = useState(null)
  const wordRefs = useRef([])
  const shayari = shayaris[currentIndex]

  const poetNames = [...new Set(shayaris.map((item) => item.poetEnglish))]

  useEffect(() => {
    wordRefs.current = []
  }, [currentIndex])

  const refresh = () => {
    const pool = activePoet
      ? shayaris.map((item, index) => item.poetEnglish === activePoet ? index : -1).filter((index) => index !== -1)
      : shayaris.map((_, index) => index)

    setCurrentIndex(randomIndex(pool, currentIndex))
    setOpenEnglish(false)
    setOpenGlossary(false)
    setActiveWord(null)
  }

  const selectPoet = (poetEnglish) => {
    setActivePoet(poetEnglish)
    const pool = poetEnglish
      ? shayaris.map((item, index) => item.poetEnglish === poetEnglish ? index : -1).filter((index) => index !== -1)
      : shayaris.map((_, index) => index)

    setCurrentIndex(randomIndex(pool, currentIndex))
    setOpenEnglish(false)
    setOpenGlossary(false)
    setActiveWord(null)
    setLibraryOpen(false)
  }

  const toggleWord = (lineIndex, wordIndex, meaning) => {
    const key = `${lineIndex}-${wordIndex}`
    setActiveWord((current) => current?.key === key ? null : { key, meaning })
  }

  return (
    <main className="page-shell">
      <section className="poetry-card" aria-live="polite">
        <header className="card-header">
          <div className="brand-mark"><Sparkles size={14} strokeWidth={1.8} /></div>
          <p>Sher-e-Mehfil</p>
          <button className="library-button" onClick={() => setLibraryOpen(true)} aria-label="Open shayar library">
            <Library size={14} />
            <span>Library</span>
          </button>
        </header>

        {activePoet && <div className="active-poet-badge">Viewing: {activePoet}</div>}

        <article className="shayari-content">
          <div className="poet-heading">
            <h1>{shayari.poetUrdu}</h1>
            <p>{shayari.poetEnglish}</p>
            {shayari.dateLabel && <span className="date-label">{shayari.dateLabel}</span>}
          </div>

          <div className="couplet">
            {shayari.lines.map((line, lineIndex) => (
              <div className="urdu-line" key={`${currentIndex}-${lineIndex}`} dir="rtl">
                {line.words.map((word, wordIndex) => (
                  <span
                    ref={(element) => { wordRefs.current[`${lineIndex}-${wordIndex}`] = element }}
                    className={`urdu-word ${activeWord?.key === `${lineIndex}-${wordIndex}` ? 'active' : ''}`}
                    key={`${word.urdu}-${wordIndex}`}
                    onMouseEnter={() => setActiveWord({ key: `${lineIndex}-${wordIndex}`, meaning: word.meaning })}
                    onMouseLeave={() => setActiveWord((current) => current?.key === `${lineIndex}-${wordIndex}` ? null : current)}
                    onClick={(event) => {
                      event.stopPropagation()
                      toggleWord(lineIndex, wordIndex, word.meaning)
                    }}
                    tabIndex="0"
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        toggleWord(lineIndex, wordIndex, word.meaning)
                      }
                    }}
                  >
                    {word.urdu}
                  </span>
                ))}
              </div>
            ))}
          </div>

          {activeWord && (
            <div className="word-tooltip" role="tooltip">{activeWord.meaning}</div>
          )}

          <div className="translations">
            {shayari.lines.map((line, index) => (
              <p key={`roman-${index}`} className="roman-line">{line.roman}</p>
            ))}
            {shayari.lines.map((line, index) => (
              <p key={`english-${index}`} className="english-line">“{line.english}”</p>
            ))}
          </div>

          <div className="expandable-area">
            <button
              className={`pill-button ${openEnglish ? 'open' : ''}`}
              onClick={() => { setOpenEnglish((value) => !value); setOpenGlossary(false) }}
              aria-expanded={openEnglish}
            >
              READ ENGLISH MEANING
              <ChevronDown size={15} />
            </button>
            {openEnglish && (
              <div className="meaning-panel"><p>{shayari.poeticMeaning}</p></div>
            )}

            <button
              className={`pill-button ${openGlossary ? 'open' : ''}`}
              onClick={() => { setOpenGlossary((value) => !value); setOpenEnglish(false) }}
              aria-expanded={openGlossary}
            >
              LITERAL WORD MEANINGS
              <ChevronDown size={15} />
            </button>
            {openGlossary && (
              <div className="glossary-grid">
                {shayari.lines.flatMap((line, lineIndex) =>
                  line.words.map((word, wordIndex) => (
                    <div className="glossary-item" key={`${lineIndex}-${wordIndex}`}>
                      <strong dir="rtl">{word.urdu}</strong>
                      <span>{word.meaning}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </article>

        <button className="refresh-button" onClick={refresh}>
          <RefreshCw size={16} />
          Refresh Shayari
        </button>

        {libraryOpen && (
          <div className="library-overlay" role="dialog" aria-modal="true" aria-label="Shayar Library">
            <div className="library-panel">
              <div className="library-header">
                <div>
                  <span className="library-kicker">SHAYAR COLLECTION</span>
                  <h2>Library</h2>
                </div>
                <button className="library-close" onClick={() => setLibraryOpen(false)} aria-label="Close library">
                  <X size={18} />
                </button>
              </div>

              <button className="all-shayars-card" onClick={() => selectPoet(null)}>
                <div className="all-shayars-icon"><Sparkles size={18} /></div>
                <div>
                  <strong>All Shayars</strong>
                  <span>Random Mix · {shayaris.length} couplets</span>
                </div>
              </button>

              <div className="poet-grid">
                {poetNames.map((poetEnglish) => {
                  const first = shayaris.find((item) => item.poetEnglish === poetEnglish)
                  const count = shayaris.filter((item) => item.poetEnglish === poetEnglish).length
                  return (
                    <button
                      className={`poet-card ${activePoet === poetEnglish ? 'selected' : ''}`}
                      key={poetEnglish}
                      onClick={() => selectPoet(poetEnglish)}
                    >
                      <h3 dir="rtl">{first.poetUrdu}</h3>
                      <p>{poetEnglish}</p>
                      <span>{count} couplets</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
