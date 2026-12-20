import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Slider } from "@workspace/ui/components/slider";
import { Textarea } from "@workspace/ui/components/textarea";
import { Copy, RefreshCw } from "lucide-react";
import { TToolProps } from "@workspace/tools/types/tool";
import { Check } from "lucide-react";
import { useState } from "react";

export const LoremIpsumGenerator = ({ mode = "popup" }: TToolProps) => {
  const isPage = mode === "page";
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState("");
  const [paragraphs, setParagraphs] = useState([3]);
  const [wordsPerParagraph, setWordsPerParagraph] = useState([50]);

  const loremWords = [
    "lorem",
    "ipsum",
    "dolor",
    "sit",
    "amet",
    "consectetur",
    "adipiscing",
    "elit",
    "sed",
    "do",
    "eiusmod",
    "tempor",
    "incididunt",
    "ut",
    "labore",
    "et",
    "dolore",
    "magna",
    "aliqua",
    "enim",
    "ad",
    "minim",
    "veniam",
    "quis",
    "nostrud",
    "exercitation",
    "ullamco",
    "laboris",
    "nisi",
    "aliquip",
    "ex",
    "ea",
    "commodo",
    "consequat",
    "duis",
    "aute",
    "irure",
    "in",
    "reprehenderit",
    "voluptate",
    "velit",
    "esse",
    "cillum",
    "fugiat",
    "nulla",
    "pariatur",
    "excepteur",
    "sint",
    "occaecat",
    "cupidatat",
    "non",
    "proident",
    "sunt",
    "culpa",
    "qui",
    "officia",
    "deserunt",
    "mollit",
    "anim",
    "id",
    "est",
    "laborum",
  ];

  const generateText = () => {
    let result = "";
    for (let p = 0; p < paragraphs[0]; p++) {
      let paragraph = "";
      for (let w = 0; w < wordsPerParagraph[0]; w++) {
        const randomWord =
          loremWords[Math.floor(Math.random() * loremWords.length)];
        paragraph +=
          (w === 0
            ? randomWord.charAt(0).toUpperCase() + randomWord.slice(1)
            : randomWord) + " ";
      }
      result += paragraph.trim() + ".\n\n";
    }
    setText(result.trim());
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className={isPage ? "mx-auto max-w-3xl space-y-6 py-4" : "space-y-4"}>
      <div className="space-y-2">
        <div className="flex justify-between gap-2 mb-2">
          <Label htmlFor="lorem-output">Generated Text</Label>
          <Button size="xs" onClick={copyToClipboard} disabled={!text}>
            {copied ? <Check size={12} /> : <Copy size={12} />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <Textarea
          id="lorem-output"
          value={text}
          readOnly
          placeholder="Click generate to create lorem ipsum text"
          className={isPage ? "h-72 text-base leading-relaxed" : "h-[100px] text-xs"}
        />
      </div>

      <div className={isPage ? "grid gap-6 md:grid-cols-2" : "space-y-4"}>
        <div className="space-y-2">
          <Label>Paragraphs: {paragraphs[0]}</Label>
          <Slider
            value={paragraphs}
            onValueChange={setParagraphs}
            max={10}
            min={1}
            step={1}
          />
        </div>

        <div className="space-y-2">
          <Label>Words per paragraph: {wordsPerParagraph[0]}</Label>
          <Slider
            value={wordsPerParagraph}
            onValueChange={setWordsPerParagraph}
            max={100}
            min={10}
            step={5}
          />
        </div>

        <Button onClick={generateText} className={isPage ? "w-full md:col-span-2" : "w-full"}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Generate Lorem Ipsum
        </Button>
      </div>
    </div>
  );
};
