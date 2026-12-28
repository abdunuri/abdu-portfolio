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

export type ProjectId = 'gagari' | 'techvent' | 'nujum' | 'nursad' | 'mailflow' | 'passport' | 'linkedin' | 'trade'

export type Project = {
  id: ProjectId
  title: string
  /** Only say "Live" when there is a public link that works. */
  status: 'Live' | 'Completed' | 'Experiment' | 'Open source'
  award?: string
  summary: string
  tech: string[]
  link?: { href: string; label: string }
  /** Label of the button that sets the project's 3D model going. */
  action: string
}

export const projects: Project[] = [
  {
    id: 'gagari',
    title: 'Gagari',
    status: 'Live',
    summary:
      'Bakery management that Zad Bakery runs on every day. Orders, stock, staff, sales and expenses go in, and the owner gets one clear report.',
    tech: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Better Auth', 'Tailwind CSS', 'Vitest'],
    link: { href: 'https://gagari.app/', label: 'Visit gagari.app' },
    action: 'Bake a batch',
  },
  {
    id: 'techvent',
    title: 'Techvent',
    status: 'Live',
    summary:
      'A place to find and book tech events in Ethiopia. Events arrive through Telegram, an admin reviews them, and the community browses the result.',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Telegram Bot API'],
    link: { href: 'https://techvent.nursad.tech/', label: 'Visit Techvent' },
    action: 'Start a wave',
  },
  {
    id: 'nujum',
    title: 'Nujum',
    status: 'Live',
    award: 'Top 6 at DevFest Addis 2026',
    summary:
      'Say what laptop you need, in English or Amharic, and get real listings from Ethiopian shops that fit your budget. Built as a team in two days, and it runs inside Telegram.',
    tech: ['Next.js', 'TypeScript', 'Express', 'Prisma', 'PostgreSQL', 'Gemini API', 'Telegram Bot API', 'Vitest'],
    link: { href: 'https://t.me/dev_post_elec_bot', label: 'Try it in Telegram' },
    action: 'Find a laptop',
  },
  {
    id: 'nursad',
    title: 'NURSAD TECH',
    status: 'Live',
    summary: 'My software studio, and the name I ship products and client work under.',
    tech: ['Next.js', 'TypeScript', 'Tailwind CSS'],
    link: { href: 'https://www.nursad.tech', label: 'Visit nursad.tech' },
    action: 'Twist the tower',
  },
  {
    id: 'mailflow',
    title: 'MailFlow',
    status: 'Open source',
    summary:
      'A Gmail assistant that sorts the inbox by rules you set and helps you answer with templates, or with AI replies if you switch them on.',
    tech: ['Python', 'Flask', 'Gmail API', 'Gemini API', 'SQLite'],
    link: { href: 'https://github.com/abdunuri/MAILFLOW', label: 'Read the code' },
    action: 'Sort the mail',
  },
  {
    id: 'passport',
    title: 'Passport Booking Bot',
    status: 'Completed',
    summary:
      'Books an Ethiopian passport appointment from a Telegram chat. It fills the forms, uploads the files and walks every step to the end.',
    tech: ['Python', 'Playwright', 'Telegram Bot API'],
    action: 'Open the gates',
  },
  {
    id: 'linkedin',
    title: 'LinkedIn Post Automation',
    status: 'Completed',
    summary: 'Writes, illustrates and schedules LinkedIn posts, all steered from a Telegram bot.',
    tech: ['Python', 'Playwright', 'Telegram Bot API', 'OpenAI API'],
    action: 'Post the week',
  },
  {
    id: 'trade',
    title: 'Trade Signal Automation',
    status: 'Experiment',
    summary: 'Reads trading signals from Telegram, works out the pair, direction and time, then drives the broker page in a browser.',
    tech: ['Python', 'Playwright', 'Telethon', 'pandas', 'APScheduler'],
    action: 'Move the market',
  },
]

/** Skills with at least one project above behind them. Choosing one lights up those projects. */
export const provenSkills = [
  'Next.js', 'TypeScript', 'Python', 'Playwright', 'Telegram Bot API',
  'Tailwind CSS', 'Prisma', 'PostgreSQL', 'Express', 'Gemini API', 'Flask', 'Vitest',
]

export const otherSkills = [
  'React', 'JavaScript', 'SQL', 'C++', 'Node.js', 'SQLite', 'REST APIs', 'BeautifulSoup', 'Git', 'Linux', 'Postman', 'Vercel',
]

export const experience = [
  {
    role: 'Freelance automation and full-stack developer',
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
