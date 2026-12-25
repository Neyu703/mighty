"""Writes src/data/exercises.json from the compact table below (run after editing it)."""

import json
import re
from pathlib import Path

MUSCLES = {
    "ch": "chest", "sh": "shoulders", "tr": "triceps", "bi": "biceps", "fo": "forearms", "la": "lats",
    "ub": "upperBack", "tp": "traps", "lb": "lowerBack", "ab": "abs", "qu": "quads", "ha": "hamstrings",
    "gl": "glutes", "ad": "adductors", "bd": "abductors", "ca": "calves",
}
EQUIPMENT = {
    "bb": "barbell", "db": "dumbbell", "ma": "machine", "ca": "cable", "sm": "smith", "bw": "bodyweight",
    "kb": "kettlebell", "ez": "ezBar", "bn": "band", "pl": "plate", "ot": "other",
}
MEASUREMENTS = {
    "wr": "weightReps", "br": "reps", "wb": "weightedBodyweight", "as": "assisted", "du": "duration",
    "wd": "weightDuration", "dd": "distanceDuration",
}

# name | equipment | measurement | primary | secondary | unilateral (1)
TABLE = """
Bench Press (Barbell)|bb|wr|ch|sh tr
Bench Press (Dumbbell)|db|wr|ch|sh tr
Bench Press (Smith Machine)|sm|wr|ch|sh tr
Bench Press (Cable)|ca|wr|ch|sh tr
Bench Press - Close Grip (Barbell)|bb|wr|tr|ch sh
Incline Bench Press (Barbell)|bb|wr|ch|sh tr
Incline Bench Press (Dumbbell)|db|wr|ch|sh tr
Incline Bench Press (Smith Machine)|sm|wr|ch|sh tr
Decline Bench Press (Barbell)|bb|wr|ch|tr
Decline Bench Press (Dumbbell)|db|wr|ch|tr
Chest Press (Machine)|ma|wr|ch|sh tr
Incline Chest Press (Machine)|ma|wr|ch|sh tr
Decline Chest Press (Machine)|ma|wr|ch|tr
Chest Fly (Dumbbell)|db|wr|ch|sh
Incline Chest Fly (Dumbbell)|db|wr|ch|sh
Chest Fly (Machine)|ma|wr|ch|sh
Pec Deck (Machine)|ma|wr|ch|sh
Cable Crossover|ca|wr|ch|sh
Low Cable Fly|ca|wr|ch|sh
Push Up|bw|br|ch|sh tr ab
Incline Push Up|bw|br|ch|sh tr
Diamond Push Up|bw|br|tr|ch sh
Chest Dip|bw|wb|ch|tr sh
Chest Dip (Assisted)|ma|as|ch|tr sh
Pullover (Dumbbell)|db|wr|la|ch tr
Pullover (Machine)|ma|wr|la|ch
Overhead Press (Barbell)|bb|wr|sh|tr
Overhead Press (Dumbbell)|db|wr|sh|tr
Overhead Press (Smith Machine)|sm|wr|sh|tr
Seated Overhead Press (Barbell)|bb|wr|sh|tr
Seated Overhead Press (Dumbbell)|db|wr|sh|tr
Shoulder Press (Machine)|ma|wr|sh|tr
Shoulder Press (Plate Loaded)|pl|wr|sh|tr
Arnold Press (Dumbbell)|db|wr|sh|tr
Push Press (Barbell)|bb|wr|sh|tr qu
Lateral Raise (Dumbbell)|db|wr|sh|
Lateral Raise (Cable)|ca|wr|sh||1
Lateral Raise (Machine)|ma|wr|sh|
Front Raise (Dumbbell)|db|wr|sh|
Front Raise (Cable)|ca|wr|sh|
Front Raise (Plate)|pl|wr|sh|
Reverse Fly (Dumbbell)|db|wr|sh|ub
Reverse Fly (Machine)|ma|wr|sh|ub
Reverse Fly (Cable)|ca|wr|sh|ub
Face Pull (Cable)|ca|wr|sh|ub tp
Upright Row (Barbell)|bb|wr|sh tp|bi
Upright Row (Cable)|ca|wr|sh tp|bi
Shrug (Barbell)|bb|wr|tp|fo
Shrug (Dumbbell)|db|wr|tp|fo
Shrug (Machine)|ma|wr|tp|
Lat Pulldown (Cable)|ca|wr|la|bi ub
Lat Pulldown (Machine)|ma|wr|la|bi ub
Lat Pulldown - Close Grip (Cable)|ca|wr|la|bi
Lat Pulldown - Underhand (Cable)|ca|wr|la|bi
Lat Pulldown (Single Arm)|ca|wr|la|bi|1
Straight Arm Pulldown (Cable)|ca|wr|la|tr
Pull Up|bw|wb|la|bi ub
Pull Up (Assisted)|ma|as|la|bi ub
Pull Up (Band)|bn|br|la|bi
Chin Up|bw|wb|la bi|ub
Chin Up (Assisted)|ma|as|la bi|ub
Neutral Grip Pull Up|bw|wb|la|bi
Muscle Up|bw|wb|la|tr ch
Bent Over Row (Barbell)|bb|wr|ub|la bi
Bent Over Row (Dumbbell)|db|wr|ub|la bi
Bent Over Row - Underhand (Barbell)|bb|wr|ub la|bi
Pendlay Row (Barbell)|bb|wr|ub|la bi lb
One Arm Row (Dumbbell)|db|wr|ub la|bi|1
Seated Row (Cable)|ca|wr|ub|la bi
Seated Row (Machine)|ma|wr|ub|la bi
Seated Wide-Grip Row (Cable)|ca|wr|ub|la bi
T Bar Row|pl|wr|ub|la bi
Chest Supported Row (Dumbbell)|db|wr|ub|la bi
Chest Supported Row (Machine)|ma|wr|ub|la bi
High Row (Machine)|ma|wr|la ub|bi
Iso-Lateral Row (Machine)|ma|wr|ub|la bi|1
Inverted Row|bw|br|ub|la bi
Deadlift (Barbell)|bb|wr|lb gl ha|tp fo qu
Deadlift (Dumbbell)|db|wr|lb gl ha|tp fo
Deadlift (Smith Machine)|sm|wr|lb gl ha|tp
Trap Bar Deadlift|ot|wr|gl qu lb|ha tp
Sumo Deadlift (Barbell)|bb|wr|gl ad|ha lb qu
Romanian Deadlift (Barbell)|bb|wr|ha gl|lb
Romanian Deadlift (Dumbbell)|db|wr|ha gl|lb
Stiff Leg Deadlift (Barbell)|bb|wr|ha|gl lb
Rack Pull (Barbell)|bb|wr|lb tp|gl ha
Good Morning (Barbell)|bb|wr|ha lb|gl
Back Extension|bw|wb|lb|gl ha
Back Extension (Machine)|ma|wr|lb|gl
Squat (Barbell)|bb|wr|qu|gl ad lb
Front Squat (Barbell)|bb|wr|qu|gl ab
Squat (Smith Machine)|sm|wr|qu|gl
Squat (Dumbbell)|db|wr|qu|gl
Squat (Bodyweight)|bw|br|qu|gl
Box Squat (Barbell)|bb|wr|qu gl|ha
Goblet Squat (Kettlebell)|kb|wr|qu|gl
Hack Squat (Machine)|ma|wr|qu|gl
Pendulum Squat (Machine)|ma|wr|qu|gl
Belt Squat (Machine)|ma|wr|qu|gl
Leg Press|ma|wr|qu|gl ad
Single Leg Press|ma|wr|qu|gl|1
Leg Extension (Machine)|ma|wr|qu|
Lunge (Barbell)|bb|wr|qu gl|ha|1
Lunge (Dumbbell)|db|wr|qu gl|ha|1
Lunge (Bodyweight)|bw|br|qu gl|ha|1
Walking Lunge (Dumbbell)|db|wr|qu gl|ha
Reverse Lunge (Dumbbell)|db|wr|gl qu|ha|1
Bulgarian Split Squat (Dumbbell)|db|wr|qu gl|ha|1
Step Up (Dumbbell)|db|wr|qu gl|ha|1
Lying Leg Curl (Machine)|ma|wr|ha|ca
Seated Leg Curl (Machine)|ma|wr|ha|ca
Standing Leg Curl (Machine)|ma|wr|ha||1
Nordic Curl|bw|br|ha|
Hip Thrust (Barbell)|bb|wr|gl|ha
Hip Thrust (Machine)|ma|wr|gl|ha
Glute Bridge (Barbell)|bb|wr|gl|ha
Glute Kickback (Cable)|ca|wr|gl|ha|1
Glute Kickback (Machine)|ma|wr|gl|ha|1
Cable Pull Through|ca|wr|gl|ha
Kettlebell Swing|kb|wr|gl ha|lb sh
Hip Abductor (Machine)|ma|wr|bd|gl
Hip Adductor (Machine)|ma|wr|ad|
Standing Calf Raise (Machine)|ma|wr|ca|
Seated Calf Raise (Machine)|ma|wr|ca|
Seated Calf Raise (Plate Loaded)|pl|wr|ca|
Calf Press on Leg Press|ma|wr|ca|
Calf Press on Seated Leg Press|ma|wr|ca|
Standing Calf Raise (Dumbbell)|db|wr|ca|
Standing Calf Raise (Smith Machine)|sm|wr|ca|
Bicep Curl (Barbell)|bb|wr|bi|fo
Bicep Curl (Dumbbell)|db|wr|bi|fo
Bicep Curl (Cable)|ca|wr|bi|fo
Bicep Curl (Machine)|ma|wr|bi|
EZ Bar Curl|ez|wr|bi|fo
Hammer Curl (Dumbbell)|db|wr|bi fo|
Hammer Curl (Cable)|ca|wr|bi fo|
Incline Curl (Dumbbell)|db|wr|bi|
Preacher Curl (Barbell)|bb|wr|bi|fo
Preacher Curl (Dumbbell)|db|wr|bi||1
Preacher Curl (Machine)|ma|wr|bi|
Concentration Curl (Dumbbell)|db|wr|bi||1
Spider Curl (Dumbbell)|db|wr|bi|
Reverse Curl (Barbell)|bb|wr|fo|bi
Wrist Curl (Barbell)|bb|wr|fo|
Reverse Wrist Curl (Dumbbell)|db|wr|fo|
Triceps Pushdown (Cable - Straight Bar)|ca|wr|tr|
Triceps Pushdown (Cable - Rope)|ca|wr|tr|
Triceps Extension (Cable)|ca|wr|tr|
Triceps Extension (Dumbbell)|db|wr|tr|
Triceps Extension (Machine)|ma|wr|tr|
Overhead Triceps Extension (Cable)|ca|wr|tr|
Skullcrusher (Barbell)|bb|wr|tr|
Skullcrusher (Dumbbell)|db|wr|tr|
Triceps Kickback (Dumbbell)|db|wr|tr||1
Triceps Dip|bw|wb|tr|ch sh
Triceps Dip (Assisted)|ma|as|tr|ch sh
Seated Dip (Machine)|ma|wr|tr|ch
Bench Dip|bw|br|tr|sh
Crunch|bw|br|ab|
Crunch (Machine)|ma|wr|ab|
Cable Crunch|ca|wr|ab|
Sit Up|bw|br|ab|
Decline Crunch|bw|wb|ab|
Hanging Leg Raise|bw|br|ab|fo
Hanging Knee Raise|bw|br|ab|fo
Lying Leg Raise|bw|br|ab|
Russian Twist|bw|wb|ab|
Torso Rotation (Machine)|ma|wr|ab|
Cable Woodchop|ca|wr|ab|sh|1
Ab Wheel|ot|br|ab|la
Plank|bw|du|ab|sh
Side Plank|bw|du|ab||1
Hollow Hold|bw|du|ab|
Dead Hang|bw|du|fo|la
Wall Sit|bw|du|qu|gl
Farmer's Walk (Dumbbell)|db|wd|fo tp|ab
Plate Pinch|pl|wd|fo|
Clean (Barbell)|bb|wr|gl qu tp|ha sh
Clean and Jerk (Barbell)|bb|wr|qu sh gl|tr tp
Snatch (Barbell)|bb|wr|gl sh tp|qu ha
Power Clean|bb|wr|gl ha tp|qu
Thruster (Barbell)|bb|wr|qu sh|gl tr
Burpee|bw|br|qu ch|sh tr ab
Box Jump|bw|br|qu gl|ca
Jump Rope|ot|du|ca|
Battle Ropes|ot|du|sh|ab
Sled Push|ot|wd|qu gl|ca
Chest Fly|db|wr|ch|sh
Chest Fly (Cable)|ca|wr|ch|sh
Upright Row|bb|wr|sh tp|bi
Spider Curl|db|wr|bi|
V Squat|ma|wr|qu|gl
Seated Leg Press (Machine)|ma|wr|qu|gl
Running|ot|dd||
Running (Treadmill)|ma|dd||
Walking|ot|dd||
Cycling|ot|dd||
Cycling (Indoor)|ma|dd||
Rowing (Machine)|ma|dd|ub|la qu
Elliptical Machine|ma|dd||
Stair Climber|ma|dd|gl qu|ca
Swimming|ot|dd|la|sh
Stretching|bw|du||
"""


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def main() -> None:
    rows: list[dict[str, object]] = []
    for line in TABLE.strip().splitlines():
        parts = line.split("|") + [""]
        name, equipment, measurement, primary, secondary, unilateral = parts[:6]
        rows.append(
            {
                "id": slug(name),
                "name": name,
                "equipment": EQUIPMENT[equipment],
                "measurement": MEASUREMENTS[measurement],
                "primary": [MUSCLES[key] for key in primary.split()],
                "secondary": [MUSCLES[key] for key in secondary.split()],
                "unilateral": unilateral == "1",
            }
        )
    ids = [row["id"] for row in rows]
    assert len(ids) == len(set(ids)), "duplicate exercise id"
    target = Path(__file__).resolve().parent.parent / "src" / "data" / "exercises.json"
    body = ",\n".join("  " + json.dumps(row) for row in rows)
    target.write_text(f"[\n{body}\n]\n", encoding="utf-8")
    print(f"{len(rows)} exercises")


if __name__ == "__main__":
    main()
