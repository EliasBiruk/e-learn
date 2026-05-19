'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useEditorStore } from '@/stores/editor-store';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';

const sectionTemplates = [
  { type: 'hero', label: 'Hero Section' },
  { type: 'features', label: 'Features' },
  { type: 'testimonials', label: 'Testimonials' },
  { type: 'pricing', label: 'Pricing' },
  { type: 'cta', label: 'Call to Action' },
  { type: 'footer', label: 'Footer' },
  { type: 'content', label: 'Content Block' },
  { type: 'gallery', label: 'Gallery' },
  { type: 'faq', label: 'FAQ' },
  { type: 'contact', label: 'Contact Form' },
];

function EditorContent() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get('project');
  const [aiPrompt, setAiPrompt] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: string; message: string }>>([]);
  const { sections, addSection, removeSection, selectSection, selectedSectionId, undo, redo, breakpoint, setBreakpoint, isDirty } = useEditorStore();
  const { toast } = useToast();

  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: async () => {
      const res = await api.get(`/projects/${projectId}`);
      return res.data.data;
    },
    enabled: !!projectId,
  });

  useEffect(() => {
    if (project?.pages?.[0]?.content?.sections) {
      useEditorStore.getState().setSections(project.pages[0].content.sections);
    }
  }, [project]);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/ai/generate', { prompt: aiPrompt, projectId });
      return res.data.data;
    },
    onSuccess: () => {
      toast({ title: 'Website generated!' });
      setAiPrompt('');
    },
    onError: () => {
      toast({ title: 'Generation failed', variant: 'destructive' });
    },
  });

  const chatMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/ai/chat', { message: chatMessage, projectId });
      return res.data.data;
    },
    onSuccess: (data) => {
      setChatHistory((prev) => [
        ...prev,
        { role: 'user', message: chatMessage },
        { role: 'assistant', message: data.message },
      ]);
      setChatMessage('');
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!projectId || !project?.pages?.[0]) return;
      await api.put(`/projects/${projectId}/pages/${project.pages[0].id}`, {
        content: { sections },
      });
    },
    onSuccess: () => toast({ title: 'Saved!' }),
  });

  const deployMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/deployments/projects/${projectId}/deploy`);
    },
    onSuccess: () => toast({ title: 'Deployment started!' }),
  });

  const handleAddSection = (type: string) => {
    addSection({
      id: `section-${Date.now()}`,
      type,
      content: { heading: `New ${type} section`, text: 'Edit this content...' },
      styles: {},
    });
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* Left Panel - Components & AI */}
      <div className="w-72 space-y-4 overflow-y-auto rounded-lg border p-4">
        <div>
          <h3 className="mb-2 font-semibold">AI Generate</h3>
          <div className="space-y-2">
            <Input
              placeholder="Describe your website..."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <Button className="w-full" onClick={() => generateMutation.mutate()} disabled={!aiPrompt || generateMutation.isPending}>
              {generateMutation.isPending ? 'Generating...' : 'Generate'}
            </Button>
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-semibold">Add Section</h3>
          <div className="grid grid-cols-2 gap-2">
            {sectionTemplates.map((tmpl) => (
              <Button key={tmpl.type} variant="outline" size="sm" onClick={() => handleAddSection(tmpl.type)} className="text-xs">
                {tmpl.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2 font-semibold">AI Chat</h3>
          <div className="mb-2 max-h-40 space-y-2 overflow-y-auto">
            {chatHistory.map((msg, i) => (
              <div key={i} className={`rounded p-2 text-xs ${msg.role === 'user' ? 'bg-primary/10' : 'bg-muted'}`}>
                <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong> {msg.message.slice(0, 200)}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="Ask AI..."
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && chatMutation.mutate()}
            />
            <Button size="sm" onClick={() => chatMutation.mutate()} disabled={!chatMessage}>
              Send
            </Button>
          </div>
        </div>
      </div>

      {/* Center - Preview */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <Button variant={breakpoint === 'desktop' ? 'default' : 'outline'} size="sm" onClick={() => setBreakpoint('desktop')}>Desktop</Button>
            <Button variant={breakpoint === 'tablet' ? 'default' : 'outline'} size="sm" onClick={() => setBreakpoint('tablet')}>Tablet</Button>
            <Button variant={breakpoint === 'mobile' ? 'default' : 'outline'} size="sm" onClick={() => setBreakpoint('mobile')}>Mobile</Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={undo}>Undo</Button>
            <Button variant="outline" size="sm" onClick={redo}>Redo</Button>
            <Button variant="outline" size="sm" onClick={() => saveMutation.mutate()} disabled={!isDirty}>
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
            <Button size="sm" onClick={() => deployMutation.mutate()}>
              {deployMutation.isPending ? 'Deploying...' : 'Deploy'}
            </Button>
          </div>
        </div>

        <div className={`mx-auto overflow-y-auto rounded-lg border bg-white dark:bg-gray-950 ${
          breakpoint === 'tablet' ? 'max-w-[768px]' : breakpoint === 'mobile' ? 'max-w-[375px]' : 'w-full'
        }`} style={{ height: 'calc(100% - 3rem)' }}>
          {sections.length === 0 ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <div className="text-center">
                <p className="text-lg font-medium">No sections yet</p>
                <p className="text-sm">Use AI or add sections from the left panel</p>
              </div>
            </div>
          ) : (
            sections.map((section) => (
              <div
                key={section.id}
                className={`cursor-pointer border-2 p-8 transition-colors ${
                  selectedSectionId === section.id ? 'border-primary' : 'border-transparent hover:border-primary/30'
                }`}
                onClick={() => selectSection(section.id)}
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-medium uppercase">{section.type}</span>
                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); removeSection(section.id); }}>Remove</Button>
                </div>
                <div className="mt-4">
                  <h2 className="text-2xl font-bold">{String(section.content.heading || section.type)}</h2>
                  <p className="mt-2 text-muted-foreground">{String(section.content.text || '')}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Panel - Properties */}
      <div className="w-64 overflow-y-auto rounded-lg border p-4">
        <h3 className="mb-4 font-semibold">Properties</h3>
        {selectedSectionId ? (
          <div className="space-y-4">
            {(() => {
              const section = sections.find((s) => s.id === selectedSectionId);
              if (!section) return <p className="text-sm text-muted-foreground">Section not found</p>;
              return (
                <>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Type</label>
                    <p className="text-sm">{section.type}</p>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Heading</label>
                    <Input
                      value={String(section.content.heading || '')}
                      onChange={(e) =>
                        useEditorStore.getState().updateSection(section.id, {
                          content: { ...section.content, heading: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-medium">Text</label>
                    <textarea
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      rows={4}
                      value={String(section.content.text || '')}
                      onChange={(e) =>
                        useEditorStore.getState().updateSection(section.id, {
                          content: { ...section.content, text: e.target.value },
                        })
                      }
                    />
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Select a section to edit its properties</p>
        )}
      </div>
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center">Loading editor...</div>}>
      <EditorContent />
    </Suspense>
  );
}
