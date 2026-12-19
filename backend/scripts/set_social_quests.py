"""Rewrites the social path with research-backed quests. Each stage builds on the
last: small hellos with acquaintances, then appreciation, opening up, group time,
and finally making others feel included.
It keeps every quest id, so everyone's progress stays where it is. It saves the old
quests to social_quests_backup.json first.
Run it from the backend folder:  .venv\\Scripts\\python -m scripts.set_social_quests"""

STAGES = {
    "notice": "Stage 1 · Notice",
    "bond": "Stage 2 · Appreciate",
    "share": "Stage 3 · Open up",
    "campfire": "Stage 4 · Gather",
    "tribe": "Stage 5 · Include",
}

# (id, stage id, label, description, alternative, guide steps, duration)
QUESTS = [
    # Stage 1 · Notice: low-pressure moments with acquaintances.
    ("smile-and-wave", "notice", "Greet a familiar face",
     "Say hi to someone you see often but have never really talked to. Research: people who "
     "have more small chats with acquaintances feel happier and more connected that day "
     "(Sandstrom & Dunn, 2014).",
     "Smile and nod at them.",
     ["Pick someone you pass often, like at the coffee machine.",
      "Say hi and use one friendly line, such as asking about their day.",
      "That's it. A few seconds counts."], "1 min"),
    ("say-morning", "notice", "Chat with someone new",
     "Start a short chat with a colleague you don't know yet. Research: people expect talking "
     "to a stranger to be awkward, but end up enjoying it far more than they predicted "
     "(Epley & Schroeder, 2014).",
     "Send them a short friendly message.",
     ["Choose someone in a relaxed moment, like the kitchen or a queue.",
      "Comment on something you share right now, like the weather or the coffee.",
      "Introduce yourself if it feels natural."], "3 min"),
    ("learn-a-name", "notice", "Ask a follow-up question",
     "Ask a colleague how they are, then ask one more question about their answer. Research: "
     "people who ask follow-up questions are liked more by the people they talk to "
     "(Huang et al., 2017).",
     "Ask your follow-up question in chat.",
     ["Ask how their day or week is going.",
      "Listen for one detail in their answer.",
      "Ask a question about that detail, like \"How did it go?\""], "3 min"),
    ("ask-how-are-you", "notice", "Find something in common",
     "Discover one thing you share with a colleague. Research: across many studies, feeling "
     "similar to someone is one of the strongest drivers of liking them (Montoya et al., 2008).",
     "Find something in common over chat.",
     ["Ask about weekends, hobbies, food or where they grew up.",
      "Share a bit about yourself too.",
      "Stop when you find a match, and enjoy it."], "5 min"),
    ("social-notice-trophy", "notice", "Notice trophy",
     "You finished the Notice stage.", None, ["Claim the trophy to complete this stage."],
     "Milestone"),

    # Stage 2 · Appreciate: noticing and naming what others do well.
    ("ask-about-hobby", "bond", "Give a specific compliment",
     "Tell a colleague one specific thing they did well. Research: people underestimate how "
     "good a compliment makes the other person feel, so they give too few (Zhao & Epley, 2021).",
     "Write the compliment in a message.",
     ["Think of something they did recently that you genuinely liked.",
      "Say exactly what it was, not just \"good job\".",
      "Keep it short and sincere."], "2 min"),
    ("thank-someone", "bond", "Say a specific thank you",
     "Thank a colleague for something they did and say how it helped. Research: helpers who "
     "were thanked were about twice as likely to help again (Grant & Gino, 2010).",
     "Leave a thank-you note on their desk.",
     ["Think of something a colleague did for you.",
      "Thank them and say how it helped you.",
      "No need to make it big. One sentence is enough."], "2 min"),
    ("kind-feedback", "bond", "Write a gratitude note",
     "Write a few lines to someone who made your work better. Research: people writing "
     "gratitude notes underestimate how happy and surprised the reader will be, and "
     "overestimate how awkward it will feel (Kumar & Epley, 2018).",
     "Send it as a message.",
     ["Pick someone who helped you, recently or long ago.",
      "Write what they did and what it meant to you.",
      "Give it to them, or send it."], "5 min"),
    ("share-a-laugh", "bond", "Celebrate someone's good news",
     "When a colleague shares good news, react with real interest and ask about it. Research: "
     "responding to good news with enthusiasm and questions builds trust and closeness "
     "(Gable et al., 2004).",
     "Reply to their news in chat with a question.",
     ["Listen for a small win: a finished project, a trip, a new skill.",
      "Show you're glad, and ask a question about it.",
      "Let them enjoy telling you more."], "3 min"),
    ("social-bond-trophy", "bond", "Appreciate trophy",
     "You finished the Appreciate stage.", None, ["Claim the trophy to complete this stage."],
     "Milestone"),

    # Stage 3 · Open up: asking, admitting and going a bit deeper.
    ("bring-a-snack", "share", "Ask for advice",
     "Ask a colleague how they would tackle something you're stuck on. Research: asking for "
     "advice makes people see you as more competent, not less (Brooks, Gino & Schweitzer, 2015).",
     "Ask for their advice in a message.",
     ["Pick someone whose work you admire.",
      "Explain the problem in one or two sentences.",
      "Ask \"How would you approach this?\" and thank them after."], "5 min"),
    ("lunch-new-person", "share", "Ask for help with something small",
     "Ask a colleague to help with a small, clear task. Research: people underestimate by "
     "about half how likely others are to say yes when asked for help (Flynn & Lake, 2008).",
     "Ask in a team chat.",
     ["Pick a small task that takes them only a few minutes.",
      "Ask when they're not busy.",
      "Thank them and tell them how it went."], "5 min"),
    ("ask-for-help", "share", "Share a lesson from a mistake",
     "Tell a colleague about a small mistake you made and what you learned. Research: teams "
     "where people feel safe admitting mistakes learn faster and perform better "
     "(Edmondson, 1999; Google's Project Aristotle, 2015).",
     "Share the lesson in a team message.",
     ["Pick a small, work-related mistake you're comfortable sharing.",
      "Say what happened and what you'd do differently.",
      "Ask if they've had something similar."], "5 min"),
    ("help-colleague", "share", "Have a deeper conversation",
     "Go past small talk with one meaningful question. Research: deep conversations with "
     "strangers felt less awkward and more connecting than people expected "
     "(Kardas, Kumar & Epley, 2022).",
     "Ask the question over chat.",
     ["Pick a calm moment with someone you've chatted with before.",
      "Ask something like \"What's been the best part of your year?\"",
      "Share your own answer too."], "10 min"),
    ("social-share-trophy", "share", "Open up trophy",
     "You finished the Open up stage.", None, ["Claim the trophy to complete this stage."],
     "Milestone"),

    # Stage 4 · Gather: time together as a group.
    ("group-coffee", "campfire", "Take a team coffee break",
     "Get three or more teammates to take a break at the same time. Research: when a call "
     "centre gave teams shared coffee breaks, productivity went up and stress went down "
     "(Pentland, 2012).",
     "Join a break someone else started.",
     ["Invite at least two teammates for a 15-minute break.",
      "Pick a time that works for everyone.",
      "Leave work topics optional."], "15 min"),
    ("tell-a-story", "campfire", "Eat lunch together",
     "Have lunch with a group of colleagues. Research: firefighter teams who ate together "
     "regularly worked better as teams (Kniffin et al., 2015).",
     "Have a shared coffee instead.",
     ["Invite a few colleagues to lunch.",
      "Sit together, even if everyone brings their own food.",
      "Put phones away for the first few minutes."], "30 min"),
    ("group-selfie", "campfire", "Make sure everyone gets heard",
     "In a meeting or group chat, invite someone quiet to share their view. Research: groups "
     "where everyone gets a similar amount of talking time solve problems better "
     "(Woolley et al., 2010).",
     "Ask for their view in a message after the meeting.",
     ["Notice who hasn't spoken yet.",
      "Ask them by name: \"What do you think?\"",
      "Listen fully and build on what they say."], "5 min"),
    ("present-topic", "campfire", "Tell a story about yourself",
     "Share a short personal story with a small group. Research: people like those who open up "
     "to them, and tend to open up in return (Collins & Miller, 1994).",
     "Write a short story in the team chat.",
     ["Choose a story you're happy to share, like a funny trip or a hobby.",
      "Keep it to about two minutes.",
      "Ask if anyone has a similar story."], "5 min"),
    ("social-campfire-trophy", "campfire", "Gather trophy",
     "You finished the Gather stage.", None, ["Claim the trophy to complete this stage."],
     "Milestone"),

    # Stage 5 · Include: making the workplace better for others.
    ("welcome-newcomer", "tribe", "Welcome a newcomer",
     "Help someone new feel part of the team. Research: newcomers who feel socially accepted "
     "perform better, are more satisfied, and are less likely to quit (Bauer et al., 2007).",
     "Send them a welcome message.",
     ["Find someone who is new to the team or building.",
      "Introduce yourself and offer to show them around.",
      "Introduce them to one other person."], "10 min"),
    ("teach-a-skill", "tribe", "Introduce two colleagues",
     "Connect two people from different teams who could help each other. Research: people "
     "who bridge separate groups come up with better ideas (Burt, 2004).",
     "Introduce them in a shared message.",
     ["Think of two people with something in common.",
      "Ask both if they'd like an introduction.",
      "Introduce them and say why you thought of it."], "10 min"),
    ("connect-departments", "tribe", "Teach a skill",
     "Show a colleague how to do something useful. Research: preparing to teach something "
     "makes you understand it better yourself (Nestojko et al., 2014).",
     "Write a short how-to note.",
     ["Pick one small skill someone wants to learn.",
      "Show it step by step.",
      "Let them try it while you help."], "15 min"),
    ("start-ritual", "tribe", "Start a team ritual",
     "Begin a small tradition your team can repeat. Research: teams with shared rituals find "
     "their work more meaningful (Kim et al., 2021).",
     "Suggest an idea and let the team vote in chat.",
     ["Suggest something simple, like a Friday question or a monthly lunch.",
      "Ask the team what would suit everyone.",
      "Try it once and keep it optional."], "10 min"),
    ("social-tribe-trophy", "tribe", "Include trophy",
     "You finished the Include stage.", None, ["Claim the trophy to complete this stage."],
     "Milestone"),
]

if __name__ == "__main__":
    import json

    from pymongo import MongoClient

    from app.config import get_settings

    settings = get_settings()
    db = MongoClient(settings.mongo_uri)[settings.mongo_db]

    old = list(db.quests.find({"path": "social"}))
    with open("social_quests_backup.json", "w", encoding="utf-8") as file:
        json.dump(old, file, ensure_ascii=False, indent=2, default=str)

    for quest_id, stage_id, label, description, alternative, steps, duration in QUESTS:
        db.quests.update_one({"_id": quest_id}, {"$set": {
            "label": label,
            "description": description,
            "alternative": alternative,
            "guideSteps": steps,
            "duration": duration,
            "unit.title": STAGES[stage_id],
        }})
    print(f"Updated {len(QUESTS)} social quests. Old ones saved to social_quests_backup.json.")
