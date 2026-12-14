import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ArrowLeft, Trash2, Eye, Clock, Star, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface HistoryItem {
  id: string;
  repo_url: string;
  repo_name: string;
  repo_owner: string;
  readme_content: string;
  version: number;
  score: number | null;
  created_at: string;
}

export default function History() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }

    const { data, error } = await supabase
      .from('readme_history')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setItems(data);
      if (data.length > 0) setSelected(data[0]);
    }
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('readme_history').delete().eq('id', id);
    if (!error) {
      const next = items.filter((i) => i.id !== id);
      setItems(next);
      if (selected?.id === id) setSelected(next[0] ?? null);
      toast({ title: 'Deleted', description: 'README removed from history' });
    }
  };

  const handleRestore = (item: HistoryItem) => {
    navigate('/', {
      state: {
        readme: item.readme_content,
        repoInfo: {
          name: item.repo_name,
          owner: item.repo_owner,
          description: '',
          language: '',
          stars: 0,
          forks: 0,
          url: item.repo_url,
        },
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 px-2">
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <span className="h-4 w-px bg-border" />
            <h1 className="font-display font-bold text-base sm:text-lg tracking-tight text-foreground">
              Generation History
            </h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {items.length === 0 ? (
          <div className="specimen-sheet rounded-lg text-center py-20 px-6 space-y-3 max-w-md mx-auto">
            <Clock className="w-10 h-10 mx-auto text-muted-foreground" />
            <p className="font-display text-lg font-semibold text-foreground">No history yet</p>
            <p className="text-sm text-muted-foreground">Generate a README to archive it here.</p>
            <div className="pt-2">
              <Button variant="default" onClick={() => navigate('/')}>
                Generate README
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-4 specimen-sheet rounded-lg divide-y divide-border overflow-hidden">
              {items.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelected(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(item);
                      }
                    }}
                    className={`p-3.5 cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                      isSelected ? 'bg-primary/8 border-l-2 border-l-primary' : 'hover:bg-muted/60'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-mono font-medium text-xs text-foreground truncate">
                        {item.repo_owner}/{item.repo_name}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        v{item.version} · {new Date(item.created_at).toLocaleDateString()}
                      </p>
                      {item.score && (
                        <div className="flex items-center gap-1 pt-0.5">
                          <Star className="w-3 h-3 text-primary" />
                          <span className="font-mono text-[11px] text-primary font-medium tabular-nums">
                            {item.score}/100
                          </span>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${item.repo_name}`}
                      className="h-7 w-7 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(item.id);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="md:col-span-8">
              {selected ? (
                <div className="specimen-sheet rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/40">
                    <span className="font-mono text-sm font-medium text-foreground truncate">
                      {selected.repo_owner}/{selected.repo_name}
                    </span>
                    <Button variant="default" size="sm" onClick={() => handleRestore(selected)} className="gap-1.5">
                      <Eye className="w-3.5 h-3.5" />
                      Restore to Editor
                    </Button>
                  </div>
                  <div className="p-6 markdown-preview max-h-[650px] overflow-y-auto scrollbar-thin">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{selected.readme_content}</ReactMarkdown>
                  </div>
                </div>
              ) : (
                <div className="specimen-sheet rounded-lg flex items-center justify-center h-64 text-sm text-muted-foreground">
                  Select a README to preview
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
