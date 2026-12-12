import ast
import math
import operator
import os
from fastapi import HTTPException
import httpx

def calculate(expression):
    binary={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,
            ast.Div:operator.truediv,ast.Pow:operator.pow,ast.Mod:operator.mod}
    functions={"sqrt":math.sqrt,"sin":math.sin,"cos":math.cos,"log":math.log,"exp":math.exp,"abs":abs}
    def value(node):
        if isinstance(node,ast.Constant) and type(node.value) in (float,int):
            return float(node.value)
        if isinstance(node,ast.Name) and node.id in {"pi","e"}:
            return getattr(math,node.id)
        if isinstance(node,ast.UnaryOp) and isinstance(node.op,(ast.USub,ast.UAdd)):
            return (-1 if isinstance(node.op,ast.USub) else 1)*value(node.operand)
        if isinstance(node,ast.BinOp) and type(node.op) in binary:
            return binary[type(node.op)](value(node.left),value(node.right))
        if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id in functions and len(node.args)==1 and not node.keywords:
            return functions[node.func.id](value(node.args[0]))
        raise ValueError()
    try:
        if len(expression)>500:
            raise ValueError()
        tree=ast.parse(expression,mode="eval")
        if sum(1 for _ in ast.walk(tree))>100:
            raise ValueError()
        result=value(tree.body)
        if not math.isfinite(result):
            raise ValueError()
        return {"answer":f"{expression} = {result:.12g}"}
    except (SyntaxError,ValueError,TypeError,ArithmeticError,RecursionError) as exc:
        raise HTTPException(422,"Use a finite arithmetic expression with numbers, pi, e or supported single-argument functions.") from exc

def execute(code, language, stdin):
    base=os.getenv("CODE_RUNNER_URL","").rstrip("/")
    if not base:
        raise HTTPException(503,"Code execution needs a configured isolated Judge0 server. Python syntax checking is available locally.")
    ids={"Python":71,"C++":54,"C":50,"Java":62,"JavaScript":63}
    token=os.getenv("CODE_RUNNER_TOKEN")
    headers={"X-Auth-Token":token} if token else {}
    try:
        response=httpx.post(base+"/submissions",params={"wait":"true"},headers=headers,timeout=20,json={
            "language_id":ids[language],"source_code":code,"stdin":stdin,"cpu_time_limit":2,
            "wall_time_limit":5,"memory_limit":128000,"max_processes_and_or_threads":32,
            "max_file_size":128,"enable_network":False})
        response.raise_for_status()
        data=response.json()
        status=data["status"]["description"]
        if data["status"]["id"]<=2:
            raise ValueError("Runner did not finish")
        return {"answer":"\n".join(str(v)[:8000] for v in [status,data.get("compile_output"),data.get("stdout"),data.get("stderr"),data.get("message")] if v),
                "accepted":data["status"]["id"]==3,"stdout":str(data.get("stdout") or "")[:8000],"language":language,"code":code,"stdin":stdin,"time":data.get("time"),"memory":data.get("memory")}
    except (httpx.HTTPError,KeyError,ValueError,TypeError) as exc:
        raise HTTPException(503,"The isolated runner could not complete this submission.") from exc
