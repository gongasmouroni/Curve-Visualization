#version 300 es

precision mediump float;

out vec4 frag_color;

uniform vec4 u_vecColor;  // Color of the point
uniform float u_fadeVar; // Random value to affect the alpha component of the vec4
uniform int u_pointForm; // New uniform to switch between the transparency modes
uniform int u_isCreeper; // New uniform to switch between circle/pacman mode and Creeper head
uniform int u_isPacMan; // New uniform to switch between circle/creeper mode to pacman mode

float fade;

void main() {
    // Coordenada do ponto dentro de um quadrado (0.0 a 1.0)
    vec2 coord = gl_PointCoord;
    
    if (u_isCreeper == 1) {
        // Invert y-coordinate to match the texture orientation (not working with normal y-coordinate)
        coord.y = 1.0 - coord.y;
        // Logic for drawing a Creeper head

        // Define the regions for eyes, nose and mouth
        bool isEye = (coord.x > 0.25 && coord.x < 0.40 && coord.y > 0.60 && coord.y < 0.75) || 
                     (coord.x > 0.60 && coord.x < 0.75 && coord.y > 0.60 && coord.y < 0.75);

        bool isMouth = (coord.x > 0.35 && coord.x < 0.65 && coord.y > 0.35 && coord.y < 0.50) || 
                       (coord.x > 0.25 && coord.x < 0.35 && coord.y > 0.20 && coord.y < 0.50) || 
                       (coord.x > 0.65 && coord.x < 0.75 && coord.y > 0.20 && coord.y < 0.50);

        bool isNose = (coord.x > 0.40 && coord.x < 0.60 && coord.y > 0.50 && coord.y < 0.60);

        // Set color based on the region
        if (isEye || isMouth || isNose) {
            frag_color = vec4(0.0f, 0.0f, 0.0f, 1.0f);  // Black for eyes, nose and mouth
        } else {
            frag_color = vec4(0.15f, 0.55f, 0.15f, 1.0f);   // Green for the face
        }
    } else if (u_isPacMan == 1) {
        // Logic for drawing Pac-Man

        // Convert coord to range (-0.5 to 0.5) to center Pac-Man
        vec2 centeredCoord = coord - vec2(0.5);

        // Calculate angle and distance from the center to find mouth
        float dist = length(centeredCoord);
        float angle = atan(centeredCoord.y, centeredCoord.x);

        // Discard fragments outside the circle (radius 0.5)
        if (dist > 0.5) {
            discard;
        }

        // Normalize angle to range 0.0 to 1.0 (so it's easier to handle Pac-Man's mouth)
        float normalizedAngle = mod(angle / (2.0 * 3.14159265), 1.0);

        // Define Pac-Man's mouth opening (e.g., 45 degrees or 1/8 of the circle)
        float mouthOpening = 0.125;

        // Draw Pac-Man's body (yellow) and mouth (remove fragments inside the mouth area)
        if (normalizedAngle > mouthOpening && normalizedAngle < (1.0 - mouthOpening)) {
            frag_color = vec4(1.0f, 1.0f, 0.0f, 1.0f);
        } else {
            discard;
        }

    }
     else {
        // Logic for drawing a circle

        // Convert coord to range (-0.5 to 0.5) to center the circle
        vec2 centeredCoord = coord - vec2(0.5);

        // Calculate distance from the center
        float dist = length(centeredCoord);

        // Discard fragments outside the circle (radius 0.5)
        if (dist > 0.5) {
            discard;
        }

        // Apply fade effect based on smoothstep() or apply fade effect based on distance
        vec3 color = u_vecColor.rgb;
        if (u_pointForm == 1) {
            fade = smoothstep(0.5, 0.2, dist);
        } else {
            fade = 1.0 / u_fadeVar / dist;
        }
        frag_color = vec4(color, fade);
    }
}
