import { Show, SignInButton, SignOutButton, useClerk, useUser } from "@clerk/react";
import SettingsCard from "./SettingsCard";

const BUTTON_CLASS =
  "h-10 rounded-xl border border-neutral-600 bg-[#171717] px-4 text-sm font-bold text-[#2d6fd6] hover:border-[#2d6fd6] hover:bg-[#2d6fd6]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2d6fd6]";

function AccountDetails() {
  const { user } = useUser();
  const { openUserProfile } = useClerk();

  if (!user) return null;

  const name = user.fullName || user.username || "TableQuest user";
  const email = user.primaryEmailAddress?.emailAddress;

  return (
    <div className="mt-5 flex flex-wrap items-center gap-4">
      <img src={user.imageUrl} alt="" className="size-14 rounded-full border border-neutral-700 object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{name}</p>
        {email && <p className="truncate text-sm text-neutral-400">{email}</p>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => openUserProfile()} className={BUTTON_CLASS}>
          Manage account
        </button>
        <SignOutButton>
          <button type="button" className={`${BUTTON_CLASS} text-red-600 hover:border-red-500 hover:bg-red-500/10`}>
            Sign out
          </button>
        </SignOutButton>
      </div>
    </div>
  );
}

function AccountSettings() {
  return (
    <SettingsCard title="Account">
      <Show when="signed-in">
        <AccountDetails />
      </Show>
      <Show when="signed-out">
        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm text-neutral-400">Sign in to manage your account.</p>
          <SignInButton mode="modal">
            <button type="button" className={BUTTON_CLASS}>
              Sign in
            </button>
          </SignInButton>
        </div>
      </Show>
    </SettingsCard>
  );
}

export default AccountSettings;
