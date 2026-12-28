export const site = {
  url: 'https://www.abdunuri.me',
  name: 'Abdulaziz Nuri',
  title: 'Abdulaziz Nuri, full-stack and automation developer',
  description:
    'Third-year software engineering student at HiLCoE in Addis Ababa, building web apps, automation and Telegram bots for real-world workflows.',
  email: 'abdulaziznuri495@gmail.com',
  links: {
    github: 'https://github.com/abdunuri',
    telegram: 'https://t.me/ANBU_H',
    upwork: 'https://www.upwork.com/freelancers/~01f82185cb154c03a9',
    fiverr: 'https://www.fiverr.com/s/42m0qyR',
    nursad: 'https://www.nursad.tech',
  },
}

export type ProjectId = 'nujum' | 'gagari' | 'techvent' | 'mailflow' | 'passport' | 'linkedin' | 'trade'

export type Project = {
  id: ProjectId
  title: string
  /** Only say "Live" when there is a public link that works. */
  status: 'Live' | 'Completed' | 'Experiment' | 'Open source'
  award?: string
  summary: string
  /** The story. Every line here is backed by the project's own code, commits or notes. Leave out what is not. */
  built?: string
  hard?: string
  learned?: string
  tech: string[]
  link?: { href: string; label: string }
}

export const projects: Project[] = [
  {
    id: 'nujum',
    title: 'Nujum',
    status: 'Live',
    award: 'Top 6 at DevFest Addis 2026',
    summary:
      'Nujum means stars. Say what laptop you need, in English or Amharic, and it finds real listings from Ethiopian shops that fit your budget. It lives inside Telegram.',
    built:
      'We were a team of two with two days. My part was the collecting: adverts from Telegram channels and shop websites, with phone numbers removed, details read out by Gemini and repeats merged.',
    hard:
      'On one shop\u2019s page the title and the price ran together, so a Core i5 at 60,000 Birr was read as 560,000. A test covered it and still passed, because a missing page was skipped quietly.',
    learned:
      'Run it twice against the real site. That is how the mistake showed up. The price now comes from its own element, and the AI is never allowed to write a price or a spec itself.',
    tech: ['Next.js', 'TypeScript', 'Express', 'Prisma', 'PostgreSQL', 'Gemini API', 'Telegram Bot API', 'Vitest'],
    link: { href: 'https://t.me/dev_post_elec_bot', label: 'Try it in Telegram' },
  },
  {
    id: 'gagari',
    title: 'Gagari',
    status: 'Live',
    summary: 'Bakery management that Zad Bakery runs on every day, in English and Amharic.',
    built:
      'Orders, stock, staff, sales and expenses go in, and the owner gets one clear report. Owners, admins, staff and viewers each see only what their role allows.',
    hard:
      'A sales day gets approved and locked, but the bakery keeps selling. Orders that arrive after approval have to leave the locked day alone and start counting on the next one.',
    learned:
      'Check the quiet screens. One wrong field name made days with uncollected cash come back as an empty list instead of an error.',
    tech: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Better Auth', 'Tailwind CSS', 'Vitest'],
    link: { href: 'https://gagari.app/', label: 'Visit gagari.app' },
  },
  {
    id: 'techvent',
    title: 'Techvent',
    status: 'Live',
    summary: 'A place to find and book tech events in Ethiopia.',
    built:
      'A Python worker collects event posts from Telegram, filters them and drops the repeats. An admin approves each one before the community sees it.',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'MongoDB', 'Python', 'Telegram Bot API'],
    link: { href: 'https://techvent.nursad.tech/', label: 'Visit Techvent' },
  },
  {
    id: 'mailflow',
    title: 'MailFlow',
    status: 'Open source',
    summary: 'A Gmail assistant that sorts the inbox by rules you set.',
    built: 'Rules run in order of priority, and replies come from templates, or from AI if you switch it on.',
    tech: ['Python', 'Flask', 'Gmail API', 'Gemini API', 'SQLite'],
    link: { href: 'https://github.com/abdunuri/MAILFLOW', label: 'Read the code' },
  },
  {
    id: 'passport',
    title: 'Passport booking bot',
    status: 'Completed',
    summary: 'Books an Ethiopian passport appointment from a Telegram chat. It fills the forms, uploads the files and walks every gate to the end.',
    tech: ['Python', 'Playwright', 'Telegram Bot API'],
  },
  {
    id: 'linkedin',
    title: 'LinkedIn post automation',
    status: 'Completed',
    summary: 'Writes, illustrates and schedules a run of LinkedIn posts, then publishes them through a real browser.',
    tech: ['Python', 'Playwright', 'Together AI'],
  },
  {
    id: 'trade',
    title: 'Trade signal automation',
    status: 'Experiment',
    summary: 'Reads trading signals from Telegram, works out the pair, direction and time, waits for the minute, then acts on the broker page.',
    tech: ['Python', 'Playwright', 'Telethon'],
  },
]

/** Skills with at least one project above behind them. Choosing one raises their towers. */
export const provenSkills = [
  'Next.js', 'TypeScript', 'Python', 'Playwright', 'Telegram Bot API',
  'Tailwind CSS', 'Prisma', 'PostgreSQL', 'MongoDB', 'Express', 'Gemini API', 'Flask', 'Vitest',
]

export const otherSkills = [
  'React', 'JavaScript', 'SQL', 'C++', 'Node.js', 'SQLite', 'REST APIs', 'BeautifulSoup', 'Git', 'Linux', 'Postman', 'Vercel',
]

export const experience = [
  {
    role: 'Freelance automation and full‑stack developer',
    period: '2024 to now',
    body: 'Scraping tools, booking automation, order systems and Telegram bots for clients. 100% Job Success and a 5-star rating on Upwork.',
  },
  {
    role: 'Founder, NURSAD TECH',
    period: '2025 to now',
    body: 'I design, build and run the products myself, Gagari and Techvent among them.',
  },
]

export const certificates = [
  { name: "CS50's Introduction to Programming with Python", issuer: 'Harvard, edX' },
  { name: 'Python Basics', issuer: 'UniAthena' },
  { name: 'HTML, CSS and JavaScript', issuer: 'Scrimba' },
  { name: 'Node.js and Express.js', issuer: 'Scrimba' },
]

/** The short answers an employer looks for first. */
export const facts = [
  { name: 'Studies', value: 'Third-year software engineering student at HiLCoE, Addis Ababa. I expect to graduate in 2028.' },
  { name: 'Grades', value: '4.0 cumulative GPA' },
  { name: 'Clients', value: '100% Job Success and a 5-star rating on Upwork' },
  { name: 'Open to', value: 'Internships, freelance work and junior roles, remote or in Addis Ababa' },
]
