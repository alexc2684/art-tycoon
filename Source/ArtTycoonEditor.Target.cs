using UnrealBuildTool;
public class ArtTycoonEditorTarget : TargetRules
{
    public ArtTycoonEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.Latest;
        IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
        ExtraModuleNames.Add("ArtTycoon");
    }
}
