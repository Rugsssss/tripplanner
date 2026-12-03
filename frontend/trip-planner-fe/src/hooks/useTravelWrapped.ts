import { toast } from "@/components/ui/toast";
import { emailTravelWrapped } from "@/api/email.api";
import { useState } from "react";

export function useTravelWrapped() {
    const [sendingEmail, setSendingEmail] = useState(false);

  async function emailWrapped() {
    try {
        setSendingEmail(true);

        await emailTravelWrapped();

        toast.add({
        title: "Travel Wrapped Sent",
        description:
            "Check your inbox for your Travel Wrapped.",
        type: "success",
        });
    } finally {
        setSendingEmail(false);
    }
    }

  async function copyWrapped(
    wrappedText: string,
  ) {
    await navigator.clipboard.writeText(
      wrappedText,
    );

    toast.add({
      title: "Copied!",
      description:
        "Travel Wrapped copied to clipboard.",
      type: "success",
    });
  }


  return {
    emailWrapped,
    copyWrapped,
    sendingEmail
  };
}