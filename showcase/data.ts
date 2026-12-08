/**
 * Demo data for the showcase.
 */
const errors: Record<string, string[]> = {
  email_demo: ['The email field must be a valid email address'],
  terms_demo: ['You must accept the terms to continue'],
}

export const demoFlash = {
  get(key: string) {
    if (key.startsWith('errors.')) return errors[key.slice(7)]
    if (key === 'izzy.toasts')
      return [
        {
          message: 'Welcome back! Your workspace is ready.',
          tone: 'success',
          title: 'Signed in',
          duration: 0,
        },
      ]
    return undefined
  },
}

export const demoData = {
  tones: ['neutral', 'brand', 'danger', 'success', 'warning', 'info'],
  appearances: ['solid', 'soft', 'outline', 'plain'],
  sizes: ['sm', 'md', 'lg'],
  countries: [
    { value: 'fr', label: 'France', group: 'Europe' },
    { value: 'de', label: 'Germany', group: 'Europe' },
    { value: 'es', label: 'Spain', group: 'Europe' },
    { value: 'it', label: 'Italy', group: 'Europe' },
    { value: 'pt', label: 'Portugal', group: 'Europe', disabled: true },
    { value: 'jp', label: 'Japan', group: 'Asia' },
    { value: 'kr', label: 'South Korea', group: 'Asia' },
    { value: 'vn', label: 'Vietnam', group: 'Asia' },
    { value: 'br', label: 'Brazil', group: 'Americas' },
    { value: 'ca', label: 'Canada', group: 'Americas' },
    { value: 'mx', label: 'Mexico', group: 'Americas' },
  ],
  frameworks: [
    {
      value: 'adonis',
      label: 'AdonisJS',
      description: 'Full-stack TypeScript framework',
      icon: 'lucide:triangle',
    },
    {
      value: 'livewire',
      label: 'Livewire',
      description: 'Server-driven components',
      icon: 'lucide:zap',
    },
    {
      value: 'alpine',
      label: 'Alpine.js',
      description: 'Sprinkles of behaviour',
      icon: 'lucide:mountain',
    },
    { value: 'edge', label: 'Edge', description: 'Templates for Node.js', icon: 'lucide:code-xml' },
    {
      value: 'tailwind',
      label: 'Tailwind CSS',
      description: 'Utility-first CSS',
      icon: 'lucide:wind',
    },
  ],
  people: [
    {
      name: 'Amélie Laurent',
      email: 'amelie@izzy.dev',
      role: 'Owner',
      status: 'Active',
      joined: '2024-03-12',
      avatar: 'online',
    },
    {
      name: 'Kenji Watanabe',
      email: 'kenji@izzy.dev',
      role: 'Admin',
      status: 'Active',
      joined: '2024-06-02',
      avatar: 'away',
    },
    {
      name: 'Sofia Martínez',
      email: 'sofia@izzy.dev',
      role: 'Editor',
      status: 'Invited',
      joined: '2025-01-19',
      avatar: 'offline',
    },
    {
      name: 'Noah Becker',
      email: 'noah@izzy.dev',
      role: 'Viewer',
      status: 'Suspended',
      joined: '2023-11-30',
      avatar: 'busy',
    },
    {
      name: 'Priya Raman',
      email: 'priya@izzy.dev',
      role: 'Editor',
      status: 'Active',
      joined: '2025-08-07',
      avatar: 'online',
    },
  ],
}
