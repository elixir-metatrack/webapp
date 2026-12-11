import { Textarea } from "@/components/ui/textarea";

import { Label } from "@/components/ui/label";

interface SshPublicKeyFormProps {
	value: string;
	onChange: (value: string) => void;
}

export function SshPublicKeyForm({ value, onChange }: SshPublicKeyFormProps) {
	const isValidFormat = /^(ssh-ed25519|ssh-rsa|ecdsa-sha2-\S+)\s+\S+/.test(
		value.trim()
	);

	return (
		<div className="space-y-4">
			<div className="space-y-2">
				<Label htmlFor="ssh-public-key">SSH public key</Label>

				<Textarea
					id="ssh-public-key"
					value={value}
					onChange={(e) => onChange(e.target.value)}
					rows={4}
					placeholder="ssh-ed25519 AAAAC3..."
					className="font-mono text-xs"
				/>

				{value && !isValidFormat && (
					<p className="text-destructive text-sm">
						Invalid SSH public key format.
					</p>
				)}
			</div>

			<div className="bg-muted space-y-2 rounded-lg p-4">
				<p className="text-sm font-medium">Generate an SSH key</p>

				<pre className="overflow-x-auto text-xs">
					ssh-keygen -t ed25519 -f ~/.ssh/metatrack-batch
				</pre>

				<p className="text-muted-foreground text-sm">
					Paste the content of the generated .pub file. Never upload or paste
					your private key.
				</p>
			</div>
		</div>
	);
}
