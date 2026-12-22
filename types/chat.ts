export type Passage = { page: number; text: string };
export type SourceFile = {
  name: string;
  pages: number;
  chunks: Passage[];
  sample?: boolean;
};

export type Quote = { text: string; source: number };

export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: Passage[];
  quotes?: Quote[];
  status?:
    | "writing"
    | "stopped"
    | "error"
    | "extract"
    | "quoted"
    | "no-match"
    | "calculated"
    | "overview";
  audit?: "checking" | "confirmed" | "unconfirmed";
  team?: boolean;
  stage?: string;
  note?: string;
};

export type Conversation = {
  id: string;
  title: string;
  file?: SourceFile;
  messages: Message[];
};
