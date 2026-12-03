import { CalendarDays, Pencil, Mail, Copy, Download, ChevronDown, Share,} from "lucide-react";

import { Button } from "@/components/ui/button";
import UserAvatar from "../Avatar/user-avatar";
import { useState } from "react";

interface ProfileHeaderProps {
  name: string;
  username: string;
  joinedDate: string;
  avatar?: string;

  followersCount: number;
  followingCount: number;

  onFollowersClick: () => void;
  onFollowingClick: () => void;
  onEdit: () => void;
  sendEmail: () => void;
  copyWrapped: () => void;
  downloadInstagramPost: () => void;
  downloadInstagramStory: () => void;
  downloadFacebookPost: () => void;
  downloadXPost: () => void;

  shareProfile: () => void;
  sendingEmail: boolean;
}

export default function ProfileHeader({
  name,
  username,
  joinedDate,
  followersCount,
  followingCount,
  onFollowersClick,
  onFollowingClick,
  avatar,
  onEdit,
  sendEmail,
  copyWrapped,
  sendingEmail,
  downloadInstagramPost,
  downloadInstagramStory,
  downloadFacebookPost,
  downloadXPost,
  shareProfile
}: ProfileHeaderProps) {
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  return (
    <section
      className="
        overflow-visible
        rounded-[2rem]
        bg-brand-teal
        px-6
        py-8
        text-brand-white
        shadow-lg
        sm:px-8
        sm:py-10
        lg:px-10
      "
    >
      <div
        className="
          flex
          flex-col
          gap-6
          lg:flex-row
          lg:items-center
          lg:justify-between
        "
      >
        <div
          className="
            flex
            min-w-0
            items-start
            gap-6
          "
        >
          
            <UserAvatar
              avatar={avatar}
              name={name}
              className="size-28 shrink-0"
            />

            {/* <AvatarFallback
              className="
                bg-brand-mint
                text-3xl
                font-semibold
                text-brand-deep
              "
            >
              {getInitials(name)}
            </AvatarFallback> */}

          <div className="min-w-0">
            <p
              className="
                text-xs
                font-semibold
                uppercase
                tracking-[0.16em]
                text-brand-yellow
              "
            >
              Your profile
            </p>

            <h1
              className="
                mt-2
                text-3xl
                font-semibold
                tracking-tight
                text-brand-white
                sm:text-4xl
              "
            >
              {name}
            </h1>

            <p className="mt-1 max-w-full truncate text-sm text-brand-mint">
              {username}
            </p>
          
            <p
              className="
                mt-3
                flex
                items-center
                gap-2
                text-sm
                text-brand-mint
              "
            >
              <CalendarDays className="size-4" />
              Member since {joinedDate}
            </p>
            <div
              className="
                mt-4
                flex
                gap-6
                text-sm
              "
            >
              <button
                type="button"
                onClick={onFollowersClick}
                className="
                  text-left
                  text-brand-mint
                  hover:text-brand-yellow
                "
              >
                <span className="font-semibold text-brand-white">
                  {followersCount}
                </span>{" "}
                Followers
              </button>

              <button
                type="button"
                onClick={onFollowingClick}
                className="
                  text-left
                  text-brand-mint
                  hover:text-brand-yellow
                "
              >
                <span className="font-semibold text-brand-white">
                  {followingCount}
                </span>{" "}
                Following
              </button>
            </div>
          </div>
        </div>

        <div
          className="
            grid
            w-full
            sm:max-w-[28rem]
            grid-cols-1
            gap-3
            sm:grid-cols-2
            lg:w-[28rem]
            lg:max-w-none
          "
        >
          <Button
            onClick={onEdit}
            className="
              w-full
              h-11
              rounded-full
              bg-brand-yellow
              px-4
              font-semibold
              text-brand-deep
              hover:bg-brand-yellow/90
              whitespace-nowrap
            "
          >
            <Pencil className="size-4" />
            Edit Profile
          </Button>

           <Button
                onClick={shareProfile}
                variant="outline"
                className="
                  w-full
                  h-11
                  rounded-full
                  border-brand-mint
                  bg-transparent
                  px-4
                  font-semibold
                  text-brand-white
                  hover:bg-brand-mint/10
                  whitespace-nowrap
                "
              >
                <Share className="size-4" />
                Share Profile
          </Button>  

          <Button
            onClick={sendEmail}
            disabled={sendingEmail}
            variant="outline"
            className="
              w-full
              h-11
              rounded-full
              border-brand-mint
              bg-transparent
              px-4
              font-semibold
              text-brand-white
              hover:bg-brand-mint/10
              whitespace-nowrap
            "
          >
            <Mail className="size-4" />
            {sendingEmail
              ? "Sending..."
              : "Email Wrapped"}
          </Button>

          <Button
            onClick={copyWrapped}
            variant="outline"
            className="
              w-full
              h-11
              rounded-full
              border-brand-mint
              bg-transparent
              px-4
              font-semibold
              text-brand-white
              hover:bg-brand-mint/10
              whitespace-nowrap
            "
          >
            <Copy className="size-4" />
            Copy Wrapped
          </Button>

        <div className="relative w-full">
          <Button
            onClick={() =>
              setDownloadMenuOpen(
                !downloadMenuOpen,
              )
            }
            variant="outline"
            className="
              w-full
              h-11
              rounded-full
              border-brand-mint
              bg-transparent
              px-4
              font-semibold
              text-brand-white
              hover:bg-brand-mint/10
              whitespace-nowrap
            "
          >
            <Download className="size-4" />
            Download Wrapped
            <ChevronDown className="size-4" />
          </Button>
          {downloadMenuOpen && (
              <div
                className="
                  absolute
                  right-0
                  top-14
                  z-50
                  w-64
                  rounded-2xl
                  bg-white
                  p-2
                  shadow-lg
                "
              >
                <button
                  className="
                    w-full
                    rounded-xl
                    px-3
                    py-2
                    text-left
                    text-brand-deep
                    hover:bg-gray-100
                  "
                  onClick={() => {
                    downloadInstagramPost()
                    setDownloadMenuOpen(false);
                  }}
                >
                  📸 Instagram Post
                </button>

                <button
                  className="
                    w-full
                    rounded-xl
                    px-3
                    py-2
                    text-left
                    text-brand-deep
                    hover:bg-gray-100
                  "
                  onClick={() => {
                    downloadInstagramStory()
                    setDownloadMenuOpen(false);
                  }}
                >
                  📱 Instagram Story
                </button>

                <button
                  className="
                    w-full
                    rounded-xl
                    px-3
                    py-2
                    text-left
                    text-brand-deep
                    hover:bg-gray-100
                  "
                  onClick={() => {
                    downloadFacebookPost()
                    setDownloadMenuOpen(false);
                  }}
                >
                  👍 Facebook Post
                </button>

                <button
                  className="
                    w-full
                    rounded-xl
                    px-3
                    py-2
                    text-left
                    text-brand-deep
                    hover:bg-gray-100
                  "
                  onClick={() => {
                    downloadXPost();
                    setDownloadMenuOpen(false);
                  }}
                >
                  𝕏 X Post
                </button>
              </div>
            )}
        </div>   
        </div>
      </div>
    </section>
  );
}
