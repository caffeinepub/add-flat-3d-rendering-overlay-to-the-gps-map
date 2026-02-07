import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Award } from 'lucide-react';

interface FounderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function FounderModal({ open, onOpenChange }: FounderModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <img
                src="/assets/generated/founder-badge.dim_128x128.png"
                alt="Founder Badge"
                className="h-32 w-32 rounded-full border-4 border-primary/20"
              />
              <div className="absolute -bottom-2 -right-2 bg-primary rounded-full p-2">
                <Award className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
          </div>
          <DialogTitle className="text-center text-2xl">Damien</DialogTitle>
          <DialogDescription className="text-center">
            <Badge variant="default" className="mt-2 text-sm px-4 py-1">
              Founder & Product Architect
            </Badge>
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-4">
          <p className="text-sm text-muted-foreground text-center leading-relaxed">
            Damien is the visionary founder and product architect behind Pulse Security Scanner. 
            With a passion for cybersecurity and privacy protection, he created this tool to help 
            users detect potential security threats in their environment.
          </p>
          <div className="bg-muted/50 rounded-lg p-4 text-center">
            <p className="text-xs text-muted-foreground">
              Building secure solutions for a safer digital world
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
