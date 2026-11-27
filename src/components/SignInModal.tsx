import React, { useState } from "react";
import { UserCheck, X } from "lucide-react";
import { CitizenProfile } from "../types";
import { AshokaEmblem } from "./AshokaEmblem";

interface SignInModalProps {
  open: boolean;
  profile: CitizenProfile;
  onClose: () => void;
  onSubmit: (name: string, contact: string) => Promise<void>;
  onSignOut: () => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  profile,
  onClose,
  onSubmit,
  onSignOut,
}) => {
  const [name, setName] = useState(profile.signed_in ? profile.name : "");
  const [contact, setContact] = useState(profile.signed_in ? profile.contact : "");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit(name.trim(), contact.trim());
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5 shadow-xl animate-modal-in">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <AshokaEmblem size="sm" tone="navy" showMotto={false} />
            <div>
              <h2
                id="signin-modal-title"
                className="text-lg font-semibold text-slate-900"
              >
                Simple Citizen Sign In
              </h2>
              <p className="text-xs text-slate-500">
                No password or OTP required — save your chat history, case bookmarks &amp; drafted notices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="citizen-name"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="citizen-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Meera Deshmukh"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="citizen-contact"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Mobile Number or Email (Optional)
            </label>
            <input
              id="citizen-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="e.g., 98XXXXXXXX or meera@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {profile.signed_in ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="text-xs font-medium text-slate-500 hover:text-red-700 cursor-pointer"
              >
                Switch to Guest
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Or continue freely as Guest
              </span>
            )}

            <button
              type="submit"
              disabled={!name.trim() || saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px]"
            >
              <UserCheck className="w-4 h-4 text-amber-400" />
              <span>{saving ? "Saving..." : "Save Profile"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
