import { useEffect, useState } from "react";
import QuestPath from "../components/QuestPath/QuestPath";

function Exercise({ quests, backend: { api } }) {
  const [colleagues, setColleagues] = useState([]);

  useEffect(() => {
    api.get("/users").then(setColleagues);
  }, [api]);

  return <QuestPath quests={quests} colleagues={colleagues} />;
}

export default Exercise;
