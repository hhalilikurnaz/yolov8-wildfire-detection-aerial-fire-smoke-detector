from fastapi import FastAPI, File
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO
from PIL import Image
import io
import json
import uvicorn

description = """
Welcome to Wildfire_Project api 

## Introduction endpoint

* `/`: **GET** request that simply redirects to API documentation. 

## Detector endpoint

* `/image-detector`: **POST** request that runs the Wildfire detection model on uploaded image and outputs the result. 

Check out documentation below 👇 for more information on each endpoint. 
"""

tags_metadata = [
    {
        "name": "Introduction Endpoint",
        "description": "Redirect to documentation"
    },

    {
        "name": "Detector Endpoint",
        "description": "Wildfire Predictor"
    }
]


app = FastAPI(
    title="🔥 Wildfire Project API",
    description=description,
    version="0.1",
    contact={
        "name": "Wildfire",
        "url": "https://wildfire-streamlit.herokuapp.com/",
    },
    openapi_tags=tags_metadata
)

# Allow requests from local React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = YOLO('best.pt')    # Load trained model

# Map class ids from the trained model to human-friendly labels.
# Adjust if your model uses different class ordering.
CLASS_MAP = {
    0: "fire",
    1: "smoke",
}


@app.get("/", tags= ["Introduction Endpoint"])
async def docs_redirect():
    """
    Simply redirects to /docs

    """
    return RedirectResponse(url='/docs')

@app.post("/predict", tags=["Detector Endpoint"])
async def image_pred(file: bytes = File(...)):
    """
    Make image prediction and return structured JSON describing detections.
    Response shape:
    {
      "detected": bool,
      "type": str | null,            # highest-confidence class label
      "confidence": float | null,   # highest confidence (0..1)
      "boxes": [                    # list of detections
         { "box": [x1,y1,x2,y2], "confidence": float, "class_id": int, "label": str }
      ]
    }
    """
    try:
        picture = Image.open(io.BytesIO(file))
        results = model(picture)
        r = results[0]

        boxes = []
        # r.boxes.xyxy, r.boxes.conf, r.boxes.cls are tensors — convert to lists
        xyxy_list = r.boxes.xyxy.tolist() if hasattr(r.boxes, 'xyxy') else []
        conf_list = r.boxes.conf.tolist() if hasattr(r.boxes, 'conf') else []
        cls_list = r.boxes.cls.tolist() if hasattr(r.boxes, 'cls') else []

        for box, conf, cls in zip(xyxy_list, conf_list, cls_list):
            cid = int(cls) if cls is not None else None
            label = CLASS_MAP.get(cid, str(cid) if cid is not None else "unknown")
            boxes.append({
                "box": [float(box[0]), float(box[1]), float(box[2]), float(box[3])],
                "confidence": float(conf),
                "class_id": cid,
                "label": label,
            })

        detected = len(boxes) > 0
        highest = max(boxes, key=lambda b: b['confidence']) if detected else None

        return {
            "detected": detected,
            "type": highest['label'] if highest else None,
            "confidence": highest['confidence'] if highest else None,
            "boxes": boxes,
        }

    except Exception as e:
        return {"error": str(e)}



if __name__=="__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)