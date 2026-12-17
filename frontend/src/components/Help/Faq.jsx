import HelpCard from "./HelpCard";

const questions = [
  ["How does TableQuest suit people with disabilities?", "You choose how the desk gets your attention: sound only if you can't see the light, light only if you can't hear it, or both. Every alert also shows as text on the screen. If flashing light is a problem, turn on \"Steady light, no flashing\". Some exercise quests have a seated option, and one press of the button clears every alert."],
  ["I find it hard to talk to new people. Do I have to do social quests?", "No. Some social quests have a low-pressure option, shown when you click the quest. Exercise and Social are separate paths, so you can focus on Exercise."],
  ["Is the health advice based on real research?", "The water plan warns you if you plan to drink more per hour than your body can handle, based on guidance from the National Academies and NIOSH. Some exercises link to a MuscleWiki video. TableQuest is not medical advice, so if you have a health condition, check with your doctor first."],
  ["What does TableQuest know about me, and who can see it?", "Your name and picture come from your sign-in account. TableQuest saves your settings, reminders, department, XP, the quests you finished, and the colleague you picked on a social quest. Other people only see your name in the colleague list, and your name and metres in your department's race."],
  ["Why is it a game and not just reminders?", "Plain reminders are easy to ignore. XP, levels, trophies and a race between departments give you a small reason to actually get up, and to keep doing it."],
  ["Will it interrupt me during meetings?", "Pick \"Light only\" for a silent signal, and set quests to come as often as suits you. One press of the button clears the alert. There is no pause button yet."],
  ["Does it work without the desk device?", "Partly. The website still shows a message and plays a short beep when a quest unlocks, unless you chose light only. Water alerts and your own reminders only show on the desk device."],
  ["What if I work part-time or flexible hours?", "Set \"Working hours today\" in Settings, and your water alerts are spread over those hours. You can also choose how often quests unlock."],
  ["My desk device doesn't beep or light up. What should I check?", "Open Settings and make sure it says \"Connected via USB\". You need Chrome or Edge, and a TableQuest tab has to stay open. Also check that your alerts aren't set to sound only or light only."],
  ["Is my progress saved if I close the tab?", "Yes. Your XP, level and finished quests are saved to your account. The desk can only alert you while TableQuest is open, though. If a quest unlocked while it was closed, it rings as soon as you come back."],
];

function Faq() {
  return (
    <HelpCard title="FAQ">
      <div className="mt-2">
        {questions.map(([question, answer]) => (
          <details key={question} className="group border-b border-neutral-700 py-3 last:border-0">
            <summary className="flex cursor-pointer list-none items-center justify-between font-bold text-white">
              {question}
              <span className="text-xl text-[#8b5cf6] transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm text-neutral-400">{answer}</p>
          </details>
        ))}
      </div>
    </HelpCard>
  );
}

export default Faq;
