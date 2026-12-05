/** Fictional demonstration conversations. Names, numbers and IDs are invented. */
export interface Scenario {
  id: string;
  label: string;
  description: string;
  text: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: "digital-arrest",
    label: "Fake police / digital arrest",
    description: "A 'police officer' threatens arrest over a parcel",
    text: `Caller: Good afternoon. This is Inspector Rajesh Verma calling from Mumbai Cyber Crime Branch. Am I speaking with Mrs. Lakshmi?
Me: Yes, who is this?
Caller: Madam, a FedEx parcel booked in your name was seized at customs. It contains 5 fake passports and drugs. A money laundering case has been registered against your Aadhaar number.
Me: What? I never sent any parcel.
Caller: That is what everyone says. A non-bailable arrest warrant has been issued. You are now under digital arrest. Stay on the video call and do not disconnect.
Caller: Do not tell anyone about this, not even your family. This is a confidential national security matter.
Caller: To prove your innocence, you must transfer your savings to the RBI verification account for checking. It is fully refundable after 24 hours.
Caller: Transfer Rs 4,80,000 within 30 minutes or the local police will come to your house and arrest you today itself.`,
  },
  {
    id: "bank-kyc",
    label: "Bank KYC / OTP scam",
    description: "An SMS and call about blocked KYC asking for an OTP",
    text: `SMS from VK-ALERTS: Dear customer, your SBl account KYC has expired. Your account will be blocked today. Update immediately: http://sbi-kyc-update.co.in/verify

Caller: Hello sir, I am calling from SBI head office KYC department. Your account will be suspended in 2 hours because KYC is not updated.
Me: I updated it last year at the branch.
Caller: Sir, new RBI rules. Don't worry, I will do it online for you. Please download the AnyDesk app from Play Store so I can help you quickly.
Caller: You will now receive a 6-digit OTP on your mobile. Please tell me the OTP for verification. Also confirm your debit card number and expiry date.
Caller: Please hurry sir, otherwise a penalty of Rs 5,000 will be charged and your account will be frozen.`,
  },
  {
    id: "relative-impersonation",
    label: "Relative needs urgent money",
    description: "A WhatsApp message from a 'son' on a new number",
    text: `WhatsApp from +91 98XXX 1X2X3:
Hi Mom, this is your son Arjun. This is my new number, I lost my phone yesterday. Save this one.
Mom, I'm in trouble. My friend had an accident and is in the hospital. They won't start the surgery without a deposit.
Please send Rs 45,000 by UPI to this number right now. I will return it tomorrow, I promise.
Please don't tell Dad, he will get angry. I can't talk on a call, the doctor is here. Only you can help me.
Please hurry Mom, it's urgent!`,
  },
];
