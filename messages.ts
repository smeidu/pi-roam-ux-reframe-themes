import { reframePlugin } from "./plugin.ts";

export const messages = reframePlugin.messages({
	en: {
		title: "UX-reframe · UI Themes",
		description: "Use your chosen theme across devices on this Pi.",
		uiTheme: "Choose a theme",
		themeNote:
			"The default follows Pi’s light or dark setting. Straight Edge pairs a soft gray sidebar with light paper. Roundacotta is light. Pineapple is dark.",
		elanor: "opinionated Elanor (default)",
		eink: "Straight Edge",
		smeidu: "Roundacotta",
		pineapple: "Pineapple",
		moreDetails: "More · Location and session details",
		sessionDetails: "Session details",
		location: "Location",
		moreAnswer: "More · Answer details",
		quote: "Quote",
		hideChat: "Hide chat",
		showChat: "Show chat",
		bottle: "Message in a bottle",
		bottleNote: "If found, return to the sea. Do not assign to agent.",
	},
	de: {
		title: "UX-reframe · UI-Designs",
		description: "Dein Design auf allen Geräten an diesem Pi verwenden.",
		uiTheme: "Design auswählen",
		themeNote:
			"Das Standarddesign folgt dem Hell- oder Dunkelmodus von Pi. Straight Edge kombiniert eine hellgraue Seitenleiste mit hellem Papier. Roundacotta ist hell, Pineapple ist dunkel.",
		elanor: "opinionated Elanor (Standard)",
		eink: "Straight Edge",
		smeidu: "Roundacotta",
		pineapple: "Pineapple",
		moreDetails: "Mehr · Ort und Sitzungsdetails",
		sessionDetails: "Sitzungsdetails",
		location: "Ort",
		moreAnswer: "Mehr · Antwortdetails",
		quote: "Zitieren",
		hideChat: "Chat ausblenden",
		showChat: "Chat einblenden",
		bottle: "Flaschenpost",
		bottleNote: "Bei Fund zurück ins Meer. Nicht an Pi delegieren.",
	},
});
