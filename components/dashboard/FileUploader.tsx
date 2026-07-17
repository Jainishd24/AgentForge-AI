"use client";

import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FileUploader() {
  return (
    <Button
      variant="outline"
      size="icon"
      title="Upload PDF"
    >
      <Paperclip className="h-4 w-4" />
    </Button>
  );
}