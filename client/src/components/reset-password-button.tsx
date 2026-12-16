import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, errorMessage } from "@/lib/queryClient";

/** Lets an admin give someone a new password. Saved passwords can't be looked up, so this is the fix for a forgotten one. */
export function ResetPasswordButton({ name, username, url }: { name: string; username: string; url: string }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const { toast } = useToast();

  const save = useMutation({
    mutationFn: () => apiRequest("PUT", url, { password }),
    onSuccess: () => {
      toast({ title: "Password Changed", description: `Give ${name} the new password. They've been signed out everywhere.` });
      setOpen(false);
    },
    onError: (error: Error) =>
      toast({ title: "Password Not Changed", description: errorMessage(error), variant: "destructive" }),
  });

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => { setPassword(""); setOpen(true); }}>
        <KeyRound className="h-4 w-4 mr-2" />
        Reset Password
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              {name} signs in as <strong>{username}</strong>. Write the new password down, because it can't be looked up later.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input id="new-password" autoComplete="off" value={password} onChange={event => setPassword(event.target.value)} />
              <p className="text-xs text-muted-foreground">At least 8 characters</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={password.length < 8 || save.isPending}>
                {save.isPending ? "Saving..." : "Save Password"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
