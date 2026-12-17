"use client";

import { useMember } from "@/lib/member";
import { links } from "@/lib/site";
import ShareButton from "@/components/site/ShareButton";

/** Section 5: the referral, called "Bring a friend". ₹250 gift card in every order: Rahul OK'd it, Ayushi chose the wording (18 Dec 2026). */
export default function BringFriend() {
  const member = useMember();
  return (
    <section className="home-sec" aria-labelledby="friend-h">
      <div className="home-friend">
        <p className="eyebrow mono">Bring a friend</p>
        <h2 id="friend-h" className="display">Good times are better with company. Bring one.</h2>
        <p className="home-sub">
          Everyone who joins the Circle gets their own link. Send it to the friends you make plans with, and they&apos;re in too.
        </p>
        <div className="home-actions">
          {member?.email ? (
            <ShareButton className="btn btn-accent btn-lg" />
          ) : (
            <a className="btn btn-accent btn-lg" href={links.circle} data-join="">
              Join the Circle <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
        <p className="home-sub">When the first drop opens, every order comes with a ₹250 gift card in the box, to give to a friend.</p>
      </div>
    </section>
  );
}
