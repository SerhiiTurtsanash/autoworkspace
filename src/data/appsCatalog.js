export const POPULAR_APPS = [
  {
    id: 'vscode',
    name: 'Visual Studio Code',
    category: 'Desarrollo',
    icon: 'Code2',
    color: '#007ACC',
    commands: {
      windows: 'start "" "code"',
      macos: 'open -a "Visual Studio Code"',
      linux: 'code &'
    },
    defaultPathHint: {
      windows: 'code (si está en PATH) o %LOCALAPPDATA%\\Programs\\Microsoft VS Code\\Code.exe',
      macos: '/Applications/Visual Studio Code.app',
      linux: '/usr/bin/code'
    }
  },
  {
    id: 'spotify',
    name: 'Spotify',
    category: 'Música & Audio',
    icon: 'Music2',
    color: '#1DB954',
    commands: {
      windows: 'start spotify:',
      macos: 'open -a "Spotify"',
      linux: 'spotify &'
    },
    defaultPathHint: {
      windows: 'Protocolo spotify: o %APPDATA%\\Spotify\\Spotify.exe',
      macos: '/Applications/Spotify.app',
      linux: 'spotify'
    }
  },
  {
    id: 'discord',
    name: 'Discord',
    category: 'Comunicación',
    icon: 'MessageSquare',
    color: '#5865F2',
    commands: {
      windows: 'start discord:',
      macos: 'open -a "Discord"',
      linux: 'discord &'
    },
    defaultPathHint: {
      windows: 'Protocolo discord: o %LOCALAPPDATA%\\Discord\\Update.exe --processStart Discord.exe',
      macos: '/Applications/Discord.app',
      linux: 'discord'
    }
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Comunicación',
    icon: 'Hash',
    color: '#4A154B',
    commands: {
      windows: 'start slack:',
      macos: 'open -a "Slack"',
      linux: 'slack &'
    },
    defaultPathHint: {
      windows: 'Protocolo slack:',
      macos: '/Applications/Slack.app',
      linux: 'slack'
    }
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'Productividad',
    icon: 'BookOpen',
    color: '#FFFFFF',
    commands: {
      windows: 'start notion:',
      macos: 'open -a "Notion"',
      linux: 'notion-app &'
    },
    defaultPathHint: {
      windows: 'Protocolo notion: o %LOCALAPPDATA%\\Programs\\Notion\\Notion.exe',
      macos: '/Applications/Notion.app',
      linux: 'notion-app'
    }
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    category: 'Productividad',
    icon: 'Feather',
    color: '#7C3AED',
    commands: {
      windows: 'start obsidian:',
      macos: 'open -a "Obsidian"',
      linux: 'obsidian &'
    },
    defaultPathHint: {
      windows: 'Protocolo obsidian: o %LOCALAPPDATA%\\Programs\\obsidian\\Obsidian.exe',
      macos: '/Applications/Obsidian.app',
      linux: 'obsidian'
    }
  },
  {
    id: 'steam',
    name: 'Steam',
    category: 'Gaming',
    icon: 'Gamepad2',
    color: '#1b2838',
    commands: {
      windows: 'start steam:',
      macos: 'open -a "Steam"',
      linux: 'steam &'
    },
    defaultPathHint: {
      windows: 'Protocolo steam: o C:\\Program Files (x86)\\Steam\\steam.exe',
      macos: '/Applications/Steam.app',
      linux: 'steam'
    }
  },
  {
    id: 'telegram',
    name: 'Telegram Desktop',
    category: 'Comunicación',
    icon: 'Send',
    color: '#229ED9',
    commands: {
      windows: 'start "" "%APPDATA%\\Telegram Desktop\\Telegram.exe"',
      macos: 'open -a "Telegram"',
      linux: 'telegram-desktop &'
    },
    defaultPathHint: {
      windows: '%APPDATA%\\Telegram Desktop\\Telegram.exe',
      macos: '/Applications/Telegram.app',
      linux: 'telegram-desktop'
    }
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'Comunicación',
    icon: 'PhoneCall',
    color: '#25D366',
    commands: {
      windows: 'start whatsapp:',
      macos: 'open -a "WhatsApp"',
      linux: 'whatsapp-for-linux &'
    },
    defaultPathHint: {
      windows: 'Protocolo whatsapp:',
      macos: '/Applications/WhatsApp.app',
      linux: 'whatsapp-for-linux'
    }
  },
  {
    id: 'terminal',
    name: 'Terminal / Consola',
    category: 'Sistema',
    icon: 'Terminal',
    color: '#10B981',
    commands: {
      windows: 'where wt >nul 2>nul && (start "" wt) || start "" powershell',
      macos: 'open -a "Terminal"',
      linux: '(x-terminal-emulator || gnome-terminal) &'
    },
    defaultPathHint: {
      windows: 'Windows Terminal (wt) o PowerShell',
      macos: 'Terminal.app',
      linux: 'Terminal predeterminada'
    }
  },
  {
    id: 'obs',
    name: 'OBS Studio',
    category: 'Streaming',
    icon: 'Video',
    color: '#302E31',
    commands: {
      windows: 'start "" "%ProgramFiles%\\obs-studio\\bin\\64bit\\obs64.exe"',
      macos: 'open -a "OBS"',
      linux: 'obs &'
    },
    defaultPathHint: {
      windows: 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe',
      macos: '/Applications/OBS.app',
      linux: 'obs'
    }
  },
  {
    id: 'tradingview',
    name: 'TradingView Desktop',
    category: 'Finanzas',
    icon: 'TrendingUp',
    color: '#2962FF',
    commands: {
      windows: 'start tradingview:',
      macos: 'open -a "TradingView"',
      linux: 'tradingview &'
    },
    defaultPathHint: {
      windows: 'Protocolo tradingview: o C:\\Program Files\\TradingView\\TradingView.exe',
      macos: '/Applications/TradingView.app',
      linux: 'tradingview'
    }
  }
];

export const BROWSERS = [
  { id: 'default', name: 'Predeterminado' },
  { id: 'chrome', name: 'Chrome' },
  { id: 'edge', name: 'Edge' },
  { id: 'brave', name: 'Brave' },
  { id: 'firefox', name: 'Firefox' },
  { id: 'arc', name: 'Arc' },
  { id: 'opera', name: 'Opera' }
];

export const WORKSPACE_TEMPLATES = [
  {
    id: 'dev',
    title: 'Desarrollo',
    icon: 'code',
    description: 'GitHub, ChatGPT, localhost y VS Code con terminal.',
    data: {
      title: 'Dev Workspace',
      links: [
        { id: 'l1', url: 'https://github.com', browser: 'chrome' },
        { id: 'l2', url: 'https://chatgpt.com', browser: 'chrome' },
        { id: 'l3', url: 'http://localhost:3000', browser: 'edge' }
      ],
      selectedApps: ['vscode', 'terminal', 'spotify'],
      customApps: [],
      delaySeconds: 1,
      folderPath: ''
    }
  },
  {
    id: 'study',
    title: 'Estudio',
    icon: 'book',
    description: 'Pomodoro, calendario, Notion y música.',
    data: {
      title: 'Sesión de Estudio',
      links: [
        { id: 'l1', url: 'https://pomofocus.io', browser: 'brave' },
        { id: 'l2', url: 'https://calendar.google.com', browser: 'default' }
      ],
      selectedApps: ['notion', 'spotify'],
      customApps: [],
      delaySeconds: 2,
      folderPath: ''
    }
  },
  {
    id: 'gaming',
    title: 'Gaming & stream',
    icon: 'gamepad',
    description: 'Discord, Steam, OBS y panel de Twitch.',
    data: {
      title: 'Setup Gaming & Stream',
      links: [
        { id: 'l1', url: 'https://dashboard.twitch.tv', browser: 'chrome' },
        { id: 'l2', url: 'https://discord.com/app', browser: 'default' }
      ],
      selectedApps: ['steam', 'discord', 'obs'],
      customApps: [],
      delaySeconds: 2,
      folderPath: ''
    }
  },
  {
    id: 'trading',
    title: 'Trading',
    icon: 'chart',
    description: 'TradingView, Binance, CoinMarketCap y Telegram.',
    data: {
      title: 'Trading Desk',
      links: [
        { id: 'l1', url: 'https://www.tradingview.com/chart', browser: 'chrome' },
        { id: 'l2', url: 'https://www.binance.com', browser: 'brave' },
        { id: 'l3', url: 'https://coinmarketcap.com', browser: 'edge' }
      ],
      selectedApps: ['tradingview', 'telegram'],
      customApps: [],
      delaySeconds: 1,
      folderPath: ''
    }
  }
];
