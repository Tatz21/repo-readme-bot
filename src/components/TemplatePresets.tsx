import { useState } from 'react';
import { Code, Terminal, BookOpen, Cpu, Package } from 'lucide-react';
import type { ReadmeOptions } from './StyleOptions';

interface TemplatePresetsProps {
  onSelect: (options: ReadmeOptions, label: string) => void;
}

const templates: Array<{
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  options: ReadmeOptions;
}> = [
  {
    name: 'React',
    icon: Code,
    options: {
      style: 'detailed',
      sections: { features: true, installation: true, usage: true, techStack: true, projectStructure: true, contributing: true, license: true, badges: true },
    },
  },
  {
    name: 'Python',
    icon: Cpu,
    options: {
      style: 'badges',
      sections: { features: true, installation: true, usage: true, techStack: true, projectStructure: false, contributing: true, license: true, badges: true },
    },
  },
  {
    name: 'CLI Tool',
    icon: Terminal,
    options: {
      style: 'minimal',
      sections: { features: true, installation: true, usage: true, techStack: false, projectStructure: false, contributing: false, license: true, badges: false },
    },
  },
  {
    name: 'Library',
    icon: Package,
    options: {
      style: 'badges',
      sections: { features: true, installation: true, usage: true, techStack: true, projectStructure: true, contributing: true, license: true, badges: true },
    },
  },
  {
    name: 'Docs',
    icon: BookOpen,
    options: {
      style: 'detailed',
      sections: { features: true, installation: true, usage: true, techStack: false, projectStructure: true, contributing: true, license: true, badges: false },
    },
  },
];

export function TemplatePresets({ onSelect }: TemplatePresetsProps) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground mr-1">Preset:</span>
      {templates.map((template) => {
        const Icon = template.icon;
        const isActive = active === template.name;
        return (
          <button
            key={template.name}
            type="button"
            onClick={() => {
              setActive(template.name);
              onSelect(template.options, template.name);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
              isActive
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-foreground/40'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {template.name}
          </button>
        );
      })}
    </div>
  );
}
