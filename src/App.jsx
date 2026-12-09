import { useEffect, useRef, useState } from 'react'
import { ChevronDown, RefreshCw, Sparkles } from 'lucide-react'
import { shayaris } from './data/shayaris'

function chooseInitialIndex(previousIndex = -1) {
  if (shayaris.length < 2) return 0
  let next
  do {
    next = Math.floor(Math.random() * shayaris.length)
  } while (next === previousIndex)
  return next
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * shayaris.length))
  const [openEnglish, setOpenEnglish] = useState(false)
  const [openGlossary, setOpenGlossary] = useState(false)
  const [activeWord, setActiveWord] = useState(null)
  const wordRefs = useRef([])
  const shayari = shayaris[currentIndex]

  useEffect(() => {
    wordRefs.current = []
  }, [currentIndex])

  const refresh = () => {
    setCurrentIndex((previous) => chooseInitialIndex(previous))
    setOpenEnglish(false)
    setOpenGlossary(false)
    setActiveWord(null)
  }

  const closePanels = () => {
    setOpenEnglish(false)
    setOpenGlossary(false)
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
          <span>روز شمارِ شعر</span>
        </header>

        <article className="shayari-content">
          <div className="poet-heading">
            <h1>{shayari.poetUrdu}</h1>
            <p>{shayari.poetEnglish}</p>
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
                        event.prevent.preventDefault()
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
            <div className="word-tooltip" role="tooltip" style={{
              left: '50%',
              top: '55%',
            }}>{activeWord.meaning}</div>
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
      </section>
    </main>
  )
}
