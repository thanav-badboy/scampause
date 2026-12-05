import type { SignalCategory } from "./types";

export interface CategoryInfo {
  label: string;
  /** Default plain-English explanation used by demo mode and as an AI fallback. */
  why: string;
  actions: string[];
  doNot: string[];
}

export const CATEGORY_INFO: Record<SignalCategory, CategoryInfo> = {
  authority_impersonation: {
    label: "Claims to be an authority",
    why: "Scammers pretend to be police, courts, banks, tax officers or courier companies because people tend to obey authority without checking. Real officials never settle cases or verify accounts over a phone or video call.",
    actions: [
      "Hang up and call the organisation yourself using the number on its official website, your bank card or your passbook.",
    ],
    doNot: ["Do not trust caller ID, uniforms, badges or official-looking documents sent on WhatsApp. They are easy to fake."],
  },
  threats_intimidation: {
    label: "Threats or intimidation",
    why: "Threats of arrest, account blocking or legal cases are designed to frighten you so you stop thinking clearly. Indian police do not arrest people over video calls, and there is no such thing as a 'digital arrest'.",
    actions: ["Stay calm. A real legal matter will come with written notice that you can verify in person."],
    doNot: ["Do not pay any 'fine', 'bail' or 'verification amount' to make a threat go away."],
  },
  urgency_deadline: {
    label: "Pressure to act immediately",
    why: "Artificial deadlines ('within 30 minutes', 'today only') stop you from pausing to check with someone. Genuine organisations give you time to verify.",
    actions: ["Take your time. End the conversation and verify before doing anything."],
    doNot: ["Do not let a deadline rush you into paying, sharing details or installing anything."],
  },
  secrecy_isolation: {
    label: "Asks you to keep it secret",
    why: "Being told not to tell family, not to disconnect, or to stay alone in a room is a classic scam tactic. It cuts you off from people who could spot the fraud.",
    actions: ["Tell a trusted family member or friend what is happening right now."],
    doNot: ["Do not stay on a call or video call just because you were told not to disconnect."],
  },
  sensitive_info_request: {
    label: "Asks for OTP, PIN or private details",
    why: "An OTP, PIN, CVV or password gives direct access to your money. No bank, police officer or government department will ever ask you for these.",
    actions: ["If you already shared an OTP, PIN or password, call your bank's official helpline now and block your cards / net banking."],
    doNot: ["Do not read out your card number, CVV, Aadhaar or PAN details to anyone who contacts you."],
  },
  payment_demand: {
    label: "Demands money or a transfer",
    why: "Requests to move money to a 'safe account', pay a 'refundable deposit' or send money urgently by UPI are the end goal of most scams. Money sent this way is very hard to recover.",
    actions: ["If you already sent money, call your bank immediately and report it on 1930 or cybercrime.gov.in. Speed matters."],
    doNot: ["Do not scan QR codes, approve UPI 'collect' requests or move money to a 'safe account' for anyone."],
  },
  remote_access: {
    label: "Asks you to install an app or share your screen",
    why: "Apps like AnyDesk, TeamViewer or unknown APK files let a stranger see and control your phone, including your banking apps and OTP messages.",
    actions: ["If you installed a remote-access app, uninstall it, turn on airplane mode and contact your bank."],
    doNot: ["Do not install apps, APK files or screen-sharing tools at a caller's request."],
  },
  emotional_manipulation: {
    label: "Emotional pressure or family impersonation",
    why: "Messages claiming a relative is in an accident, in trouble, or 'using a new number' play on love and fear. Scammers rely on you reacting before checking.",
    actions: ["Call your relative on their old, known number, or ask a family member to check on them in person."],
    doNot: ["Do not send money to a 'new number' until you have spoken to the person by voice on a number you already know."],
  },
};

export const UNIVERSAL_ACTIONS = [
  "Pause. End the call or stop replying. You can always get back to a real organisation later.",
  "Verify independently using an official phone number or website you find yourself, not one given in the message.",
];

export const UNIVERSAL_DO_NOT = [
  "Never share an OTP, PIN, password or banking credentials.",
  "Do not transfer money under pressure.",
];

export const BASE_CHECKLIST = [
  "I have stopped responding to the caller or sender.",
  "I have NOT shared any OTP, PIN, password or card details.",
  "I have NOT sent money or approved any payment request.",
  "I have contacted the organisation using its official number or website.",
  "I have told a trusted family member or friend.",
  "If money or details were already shared, I have called my bank and the 1930 cybercrime helpline.",
];
