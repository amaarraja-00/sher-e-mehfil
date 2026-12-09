const POET_DATA = {
  'Jaun Elia': ['جون ایلیا', '1946–2007'],
  'Faiz Ahmed Faiz': ['فیض احمد فیض', '1911–1984'],
  'Parveen Shakir': ['پروین شاکر', '1952–1994'],
  'Mirza Ghalib': ['مرزا غالب', '1797–1869'],
  'Allama Iqbal': ['علامہ محمد اقبال', '1877–1938'],
  'Zia Jalandhari': ['ضیاء جالندھری', '1917–2010'],
}

const fallbackPool = [
  ['دل کی دہلیز پر مہتاب کا سایہ ہے','A silver moonlight rests at the threshold of the heart','Dil ki dehleez par meh-tāb kā sāya hai','The moonlit shadow waits where quiet hopes begin','مهتاب','moonlight','sایہ','shadow','دہلیز','threshold'],
  ['رات نے خوابوں کو خاموشی سکھائی','Night taught its dreams the language of silence','Raat ne khwabon ko khamoshi sikhāyi','Night gently taught silence to every dream','رات','night','خواب','dream','خاموشی','silence'],
  ['صبح کی امید آنکھوں میں چمکی','Hope shimmered again within the eyes','Subah ki umeed aankhon mein chamki','Hope sparked anew in the waiting eyes','صبح','morning','امید','hope','آنکھ','eye'],
]

function fallbackShayari(poetEnglish) {
  const [poetUrdu, dateLabel] = POET_DATA[poetEnglish] || POET_DATA['Jaun Elia']
  const template = fallbackPool[Math.floor(Math.random() * fallbackPool.length)]
  const words1 = template[4] && template[5] ? [
    { urdu: template[4], meaning: template[5] },
  ] : []
  return {
    poetUrdu,
    poetEnglish: POET_DATA[poetEnglish] ? poetEnglish : 'Jaun Elia',
    dateLabel,
    lines: [
      { words: words1.length ? words1 : [{urdu:'یہ',meaning:'this'}], roman: template[2], english: template[3] },
      { words: [{urdu:'خاموش',meaning:'quiet'}], roman: template[2], english: template[1] },
    ],
    poeticMeaning: 'A newly imagined moment turns quiet observation into a tender thought about hope, memory, and the human heart.',
  }
}

function validShayari(value) {
  return value && value.poetUrdu && value.poetEnglish && Array.isArray(value.lines) && value.lines.length > 0
}

export async function generateShayari(poetEnglish = null) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  const targetPoet = poetEnglish || 'a classical Urdu poet'

  if (!apiKey) {
    return {
      shayari: fallbackShayari(poetEnglish),
      message: 'API generation is not configured yet; a curated fallback shayari was added.',
      configured: false,
    }
  }

  const prompt = `Create one original two-line Urdu shayari in the style of ${targetPoet}. Return only valid JSON with this exact schema: {poetUrdu:string,poetEnglish:string,dateLabel:string,lines:[{words:[{urdu:string,meaning:string}],roman:string,english:string}],poeticMeaning:string}. Use original words; do not copy a famous couplet. Respect the active poet if provided. Word meanings must be short English translations and words must appear in reading order.`

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, responseMimeType: 'application/json' } }),
  })

  if (!response.ok) throw new Error(`Gemini request failed (${response.status}).`)
  const data = await response.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('The model returned no shayari.')

  let shayari
  try { shayari = JSON.parse(text.replace(/```json|```/gi, '').trim()) } catch { throw new Error('The model returned an invalid shayari format.') }
  if (!validShayari(shayari)) throw new Error('The model returned incomplete shayari data.')

  if (poetEnglish) {
    const metadata = POET_DATA[poetEnglish]
    if (metadata) shayari.poetUrdu = metadata[0], shayari.poetEnglish = poetEnglish, shayari.dateLabel = metadata[1]
  }

  return { shayari, message: 'A brand-new shayari was generated and saved.', configured: true }
}
