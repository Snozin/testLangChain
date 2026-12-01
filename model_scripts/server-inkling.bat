set current_model_dir=".\IA Models\Inkling\Inkling-2-Mini-GSQ-RCO-IQ3_S.gguf"
set models_dir="C:\Dev\IA Models"
set port=8080
set contextSize=45000
set alias="Inkling"

.\llama.cpp\llama-server.exe ^
-m %current_model_dir% ^
--models-dir %models_dir% ^
-c %contextSize% ^
-ngl all ^
--parallel 1 ^
--jinja ^
--context-shift ^
--reasoning on ^
--port %port% ^
--cache-type-k q8_0 ^
--cache-type-v q8_0 ^
--flash-attn on ^
--temp 0.4 ^
--top-p 0.95 ^
--top-k 20 ^
-a %alias%