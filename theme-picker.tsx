import { ErrorLine, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type PreferenceControlProps, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useId } from "react";
import { ReframeEnabled, ReframeTheme, themes } from "./contract.ts";
import { messages } from "./messages.ts";
import "./themes.css";
import "./theme-picker.css";

export function ThemePicker({ label, description }: PreferenceControlProps) {
	const [enabled] = usePreference(ReframeEnabled);
	const [theme, setTheme] = usePreference(ReframeTheme);
	const save = useAction();
	const name = useId();
	const { t } = useMessages(messages);
	if (!enabled) return null;
	return (
		<li className="rf-themes">
			<fieldset aria-describedby={name} aria-busy={save.pending}>
				<legend>{label}</legend>
				<div className="rf-options">
					{themes.map((id) => (
						<label key={id} data-rf-option={id}>
							<input
								type="radio"
								name={name}
								value={id}
								checked={id === theme}
								onChange={() => save.run((ctx) => setTheme(id, ctx))}
							/>
							<span className="rf-sample" aria-hidden="true">
								<span className="rf-sample-rail" />
								<span className="rf-sample-text">Aa</span>
								<span className="rf-sample-send">↑</span>
							</span>
							<span>{t(id)}</span>
						</label>
					))}
				</div>
				<p id={name}>{description}</p>
				{save.error && <ErrorLine text={save.error} />}
			</fieldset>
		</li>
	);
}
