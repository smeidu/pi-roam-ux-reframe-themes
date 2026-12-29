import type { FacetSelf } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, MoreHorizIcon, Popover, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import {
	AnswerFoot,
	type AnswerFootProps,
	ComposerFooterView,
	type ComposerFooterViewProps,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useRef } from "react";
import { ReframeEnabled, ReframeTheme } from "./contract.ts";
import { messages } from "./messages.ts";
import "./more-menus.css";

export function installMoreMenus(self: FacetSelf) {
	self.contribute(Components, [
		componentOf(ComposerFooterView, ComposerFooter, { replaces: true }),
		componentOf(AnswerFoot, AnswerFooter, { replaces: true }),
	]);
}

function useMoreMenuTheme() {
	const [enabled] = usePreference(ReframeEnabled);
	const [theme] = usePreference(ReframeTheme);
	return enabled && (theme === "pineapple" || theme === "smeidu") ? theme : null;
}

function ComposerFooter(props: ComposerFooterViewProps) {
	const { BuiltIn } = props;
	const theme = useMoreMenuTheme();
	if (!theme) return <BuiltIn {...props} />;
	if (theme === "pineapple") return <BuiltIn {...props} location={null} figures={<SessionMore {...props} />} />;
	return (
		<BuiltIn
			{...props}
			location={null}
			figures={null}
			pickers={
				<>
					{props.pickers}
					<SessionMore {...props} inline />
				</>
			}
		/>
	);
}

// Render the original controls, not copies: the native pickers, permissions,
// accessible names and nested breakdowns remain Pi's.
function SessionMore({ location, figures, inline }: ComposerFooterViewProps & { inline?: boolean }) {
	const { t } = useMessages(messages);
	return (
		<Popover.Root>
			<Popover.Trigger data-rf-more="session" aria-label={t("moreDetails")} title={t("moreDetails")}>
				<MoreHorizIcon />
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="top" align={inline ? "start" : "end"}>
					<Popover.Popup data-rf-menu="session" aria-label={t("sessionDetails")}>
						<Popover.Title>{t("sessionDetails")}</Popover.Title>
						<div className="rf-location">
							{t("location")}
							{location}
						</div>
						{figures}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function AnswerFooter(props: AnswerFootProps) {
	const { BuiltIn, quote, timeNode } = props;
	if (!useMoreMenuTheme() || (!quote && !timeNode)) return <BuiltIn {...props} />;
	return <BuiltIn {...props} timeNode={null} quoteButton={<AnswerMore {...props} />} />;
}

function AnswerMore({ quote, time }: AnswerFootProps) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	const quoting = useRef(false);
	return (
		<Popover.Root popup={popup}>
			<Popover.Trigger aria-label={t("moreAnswer")} title={t("moreAnswer")} data-rf-more="answer">
				<MoreHorizIcon />
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="top">
					<Popover.Popup
						data-rf-menu="answer"
						aria-label={t("moreAnswer")}
						finalFocus={(closeType) => {
							// Escape returns to More, but Quote hands focus to the composer.
							const restore = !quoting.current && (closeType === "keyboard" || closeType === "");
							quoting.current = false;
							return restore;
						}}
					>
						{quote && (
							<button
								type="button"
								data-transcript-quote=""
								onClick={() => {
									quoting.current = true;
									popup.onOpenChange(false);
									quote();
								}}
							>
								{t("quote")}
							</button>
						)}
						{time && <time dateTime={time.dateTime}>{time.label}</time>}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
