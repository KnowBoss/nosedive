const modeInputs = document.querySelectorAll('input[name="mode"]');
const copyStatus = document.getElementById("copy-status");
const copyTimers = new WeakMap();
const promptField = document.getElementById("agent-prompt");
const chatPrompt = promptField.defaultValue;
const promptCopy = document.querySelector('[data-copy="prompt"]');
const promptCopyLabel = promptCopy.lastChild.textContent;

function updateMode() {
	for (const input of modeInputs) {
		document.getElementById(input.value + "-note").hidden = !input.checked;
	}
	const brijMode = document.querySelector('input[name="mode"][value="brij"]').checked;
	promptField.value = brijMode ? chatPrompt + " Then join Brij." : chatPrompt;
	promptField.setSelectionRange(0, 0);
	promptField.scrollLeft = 0;
}

for (const input of modeInputs) {
	input.addEventListener("change", () => {
		updateMode();
		clearTimeout(copyTimers.get(promptCopy));
		promptCopy.lastChild.textContent = promptCopyLabel;
		copyStatus.textContent = "";
	});
}
updateMode();

for (const button of document.querySelectorAll("[data-copy]")) {
	const label = button.lastChild;
	const originalLabel = label.textContent;

	button.addEventListener("click", async () => {
		const isCli = button.dataset.copy === "cli";
		const source = isCli ? document.getElementById("cli-command") : promptField;

		clearTimeout(copyTimers.get(button));
		try {
			await navigator.clipboard.writeText(isCli ? source.textContent : source.value);
			label.textContent = "Copied";
			copyStatus.textContent = isCli ? "Command copied" : "Prompt copied";
			copyTimers.set(button, setTimeout(() => {
				label.textContent = originalLabel;
				copyStatus.textContent = "";
			}, 2200));
		} catch {
			label.textContent = originalLabel;
			if (isCli) {
				const selection = window.getSelection();
				const range = document.createRange();
				range.selectNodeContents(source);
				selection.removeAllRanges();
				selection.addRange(range);
			} else {
				source.focus();
				source.select();
			}
			copyStatus.textContent = "Text selected. Copy it with your browser or keyboard.";
		}
	});
}
