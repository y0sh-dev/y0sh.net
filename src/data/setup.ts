export interface SetupItem {
  label: string;
  value: string;
  note?: string;
  href?: string;
}

export interface SetupGroup {
  title: string;
  items: SetupItem[];
}

export const dotfilesRepo = {
  name: 'y0sh-dev/yosana-dotfiles',
  url: 'https://github.com/y0sh-dev/yosana-dotfiles',
  manager: 'yadm',
};

export const setupGroups: SetupGroup[] = [
  {
    title: 'Core',
    items: [
      { label: 'OS', value: 'Arch Linux' },
      { label: 'Dotfiles', value: 'yadm', href: 'https://github.com/y0sh-dev/yosana-dotfiles' },
      { label: 'Portal', value: 'xdg-desktop-portal' },
    ],
  },
  {
    title: 'Compositor & Shell',
    items: [
      { label: 'Compositor', value: 'Hyprland' },
      { label: 'Widgets / Bar', value: 'QuickShell / Eww' },
      { label: 'Launcher', value: 'Rofi' },
      { label: 'Notification', value: 'SwayNC' },
    ],
  },
  {
    title: 'Terminal & Editor',
    items: [
      { label: 'Terminal', value: 'Kitty' },
      { label: 'Shell', value: 'Zsh' },
      { label: 'Editor', value: 'Neovim' },
    ],
  },
  {
    title: 'Utilities & Audio',
    items: [
      { label: 'Audio', value: 'PipeWire' },
      { label: 'Screenshot', value: 'Satty' },
      { label: 'Colours', value: 'pywal' },
      { label: 'Fonts', value: 'fontconfig' },
    ],
  },
];
